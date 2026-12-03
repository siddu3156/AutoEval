"""
Evaluation routes: run AI evaluation, get result, update marks, approve.
"""
import os, pathlib, base64
from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from PIL import Image
from database import get_db
import models, auth

router = APIRouter(prefix="/evaluate", tags=["evaluation"])

POPPLER_PATH = r"C:\Users\Siddaling\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin"


def _extract_text_from_path(file_path: str) -> str:
    """Extract text from PDF or DOCX."""
    ext = pathlib.Path(file_path).suffix.lower()
    try:
        if ext == ".docx":
            from docx import Document
            doc = Document(file_path)
            return " ".join(p.text for p in doc.paragraphs if p.text.strip())
        elif ext == ".pdf":
            from pdf2image import convert_from_path
            from Utils.ocr import ocr_from_image
            import tempfile, shutil
            tmp = pathlib.Path(tempfile.mkdtemp())
            try:
                pages = convert_from_path(file_path, poppler_path=POPPLER_PATH, dpi=200)
                texts = []
                for i, page in enumerate(pages):
                    img_path = str(tmp / f"page_{i}.png")
                    page.convert("RGB").save(img_path, "PNG")
                    texts.append(ocr_from_image(img_path))
                return " ".join(texts)
            finally:
                shutil.rmtree(str(tmp), ignore_errors=True)
        else:
            # Try as image
            from Utils.ocr import ocr_from_image
            return ocr_from_image(file_path)
    except Exception as e:
        print(f"[Eval] Text extraction failed for {file_path}: {e}")
        return ""


def _extract_pages_as_images(file_path: str):
    """Return list of PIL Images for a PDF or image file."""
    ext = pathlib.Path(file_path).suffix.lower()
    if ext == ".pdf":
        from pdf2image import convert_from_path
        return convert_from_path(file_path, poppler_path=POPPLER_PATH, dpi=200)
    elif ext in {".jpg", ".jpeg", ".png"}:
        return [Image.open(file_path).convert("RGB")]
    elif ext == ".docx":
        return []  # Cannot render DOCX pages to image easily
    return []


def _generate_feedback(text_sim: float, diagram_sim: float, ref_text: str, student_text: str) -> dict:
    """Generate simple AI feedback based on similarity scores."""
    if text_sim >= 0.75:
        correct = "Student has covered the main concepts from the reference answer."
        missing = "Minor points may be missing."
    elif text_sim >= 0.4:
        correct = "Student has addressed some key points from the reference answer."
        missing = "Several important concepts from the reference answer are not covered."
    else:
        correct = "Student's response has limited overlap with the reference answer."
        missing = "Many key concepts from the reference answer are absent."

    if diagram_sim >= 0.6:
        diag_fb = "Diagram or visual content appears relevant to the reference."
    elif diagram_sim > 0:
        diag_fb = "Diagram detected but similarity to reference visual content is low."
    else:
        diag_fb = "No diagram detected in the student's answer sheet."

    overall = text_sim * 0.65 + diagram_sim * 0.35
    if overall >= 0.7:
        suggestion = "Good performance. Review minor gaps for improvement."
    elif overall >= 0.4:
        suggestion = "Adequate response. Student should revise key concepts and add more detail."
    else:
        suggestion = "Student needs to study the topic more thoroughly and practice structured answers."

    return {
        "correct_points": correct,
        "missing_points": missing,
        "incorrect_points": "Review answer for incomplete sentences or misidentified terms." if text_sim < 0.5 else "No major incorrect statements identified.",
        "diagram_feedback": diag_fb,
        "suggestions": suggestion,
    }


@router.post("/{exam_id}/{student_id}")
def run_evaluation(
    exam_id: int,
    student_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    # Validate ownership
    exam = db.query(models.Examination).filter(
        models.Examination.id == exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(404, "Examination not found.")

    student = db.query(models.Student).filter(
        models.Student.id == student_id,
        models.Student.exam_id == exam_id,
    ).first()
    if not student:
        raise HTTPException(404, "Student not found.")

    if not exam.ref_answer_path or not student.answer_sheet_path:
        raise HTTPException(400, "Reference answer or student answer sheet is missing.")

    # 1. Extract reference text
    ref_text = _extract_text_from_path(exam.ref_answer_path)

    # 2. Extract student text via OCR/DOCX
    student_text = _extract_text_from_path(student.answer_sheet_path)

    # 3. Text similarity (SBERT)
    from Utils.similarity import text_similarity
    text_sim = text_similarity(ref_text, student_text) if ref_text and student_text else 0.0

    # 4. Diagram similarity (CLIP)
    diagram_sim = 0.0
    text_img_b64 = ""
    diagram_img_b64 = ""
    try:
        from Utils.image_similarity import image_similarity
        from Utils.segmentation import segment_lines_and_find_diagrams
        import numpy as np, tempfile, shutil

        ref_pages = _extract_pages_as_images(exam.ref_answer_path)
        stu_pages = _extract_pages_as_images(student.answer_sheet_path)

        if ref_pages and stu_pages:
            tmp = pathlib.Path(tempfile.mkdtemp())
            try:
                ref_np = np.array(ref_pages[0].convert("RGB"))
                stu_np = np.array(stu_pages[0].convert("RGB"))
                _, ref_diag_folder = segment_lines_and_find_diagrams(ref_np, str(tmp / "ref"))
                _, stu_diag_folder = segment_lines_and_find_diagrams(stu_np, str(tmp / "stu"))

                ref_diag_imgs, stu_diag_imgs = [], []
                if ref_diag_folder and os.path.exists(ref_diag_folder):
                    for f in os.listdir(ref_diag_folder):
                        ref_diag_imgs.append(Image.open(os.path.join(ref_diag_folder, f)).convert("RGB"))
                if stu_diag_folder and os.path.exists(stu_diag_folder):
                    for f in os.listdir(stu_diag_folder):
                        stu_diag_imgs.append(Image.open(os.path.join(stu_diag_folder, f)).convert("RGB"))

                if ref_diag_imgs and stu_diag_imgs:
                    scores = image_similarity(ref_diag_imgs[0], stu_diag_imgs)
                    diagram_sim = float(max(scores)) if scores else 0.0
                    buf = BytesIO()
                    stu_diag_imgs[0].save(buf, "PNG")
                    diagram_img_b64 = base64.b64encode(buf.getvalue()).decode()

                # Student page thumbnail
                buf = BytesIO()
                stu_pages[0].resize((600, int(600 * stu_pages[0].height / stu_pages[0].width))).save(buf, "PNG")
                text_img_b64 = base64.b64encode(buf.getvalue()).decode()
            finally:
                shutil.rmtree(str(tmp), ignore_errors=True)
    except Exception as e:
        print(f"[Eval] Diagram similarity failed: {e}")

    # 5. Compute AI marks
    text_weight, diagram_weight = 0.65, 0.35
    combined_sim = text_sim * text_weight + diagram_sim * diagram_weight
    ai_marks = round(combined_sim * exam.total_marks, 2)

    # 6. Generate feedback
    fb = _generate_feedback(text_sim, diagram_sim, ref_text, student_text)

    # 7. Save result
    existing = db.query(models.EvaluationResult).filter(
        models.EvaluationResult.student_id == student_id
    ).first()
    if existing:
        result = existing
    else:
        result = models.EvaluationResult(student_id=student_id, exam_id=exam_id)
        db.add(result)

    result.ocr_text = student_text
    result.text_similarity = text_sim
    result.diagram_similarity = diagram_sim
    result.ai_marks = ai_marks
    result.approved = False
    result.ai_feedback = f"Text similarity: {text_sim:.2%}. Diagram similarity: {diagram_sim:.2%}."
    result.correct_points = fb["correct_points"]
    result.missing_points = fb["missing_points"]
    result.incorrect_points = fb["incorrect_points"]
    result.diagram_feedback = fb["diagram_feedback"]
    result.suggestions = fb["suggestions"]
    result.text_img_b64 = text_img_b64
    result.diagram_img_b64 = diagram_img_b64

    db.commit(); db.refresh(result)

    return _result_dict(result, student, exam)


def _result_dict(r: models.EvaluationResult, s: models.Student, e: models.Examination) -> dict:
    return {
        "id": r.id,
        "student": {"id": s.id, "name": s.name, "roll_number": s.roll_number, "class_name": s.class_name, "section": s.section},
        "examination": {"id": e.id, "name": e.name, "subject": e.subject, "total_marks": e.total_marks},
        "text_similarity": round(r.text_similarity * 100, 1),
        "diagram_similarity": round(r.diagram_similarity * 100, 1),
        "ai_marks": r.ai_marks,
        "teacher_marks": r.teacher_marks,
        "approved": r.approved,
        "ai_feedback": r.ai_feedback,
        "correct_points": r.correct_points,
        "missing_points": r.missing_points,
        "incorrect_points": r.incorrect_points,
        "diagram_feedback": r.diagram_feedback,
        "suggestions": r.suggestions,
        "ocr_text": r.ocr_text or "",
        "text_img_b64": r.text_img_b64 or "",
        "diagram_img_b64": r.diagram_img_b64 or "",
        "teacher_feedback": r.teacher_feedback or "",
        "created_at": r.created_at.isoformat(),
    }


class UpdateResultRequest(BaseModel):
    teacher_marks: float | None = None
    teacher_feedback: str | None = None
    approved: bool | None = None


@router.put("/{eval_id}")
def update_result(
    eval_id: int,
    req: UpdateResultRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    result = db.query(models.EvaluationResult).filter(
        models.EvaluationResult.id == eval_id
    ).first()
    if not result:
        raise HTTPException(404, "Evaluation result not found.")
    # Validate ownership
    exam = db.query(models.Examination).filter(
        models.Examination.id == result.exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(403, "Access denied.")

    if req.teacher_marks is not None:
        result.teacher_marks = req.teacher_marks
    if req.teacher_feedback is not None:
        result.teacher_feedback = req.teacher_feedback
    if req.approved is not None:
        result.approved = req.approved
    db.commit(); db.refresh(result)
    student = result.student
    return _result_dict(result, student, exam)


@router.get("/{eval_id}")
def get_result(
    eval_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    result = db.query(models.EvaluationResult).filter(
        models.EvaluationResult.id == eval_id
    ).first()
    if not result:
        raise HTTPException(404, "Evaluation not found.")
    exam = db.query(models.Examination).filter(
        models.Examination.id == result.exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(403, "Access denied.")
    return _result_dict(result, result.student, exam)
