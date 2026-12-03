"""
Examination routes: create, list, get, delete, upload files.
"""
import os, shutil, pathlib
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from database import get_db
import models, auth

router = APIRouter(prefix="/examinations", tags=["examinations"])

UPLOAD_BASE = pathlib.Path(__file__).parent.parent / "uploads"
ALLOWED_Q_PAPER = {".pdf", ".jpg", ".jpeg", ".png", ".docx"}
ALLOWED_REF_ANSWER = {".pdf", ".docx"}
ALLOWED_ANSWER_SHEET = {".pdf", ".docx"}


def _save_upload(file: UploadFile, folder: pathlib.Path) -> str:
    folder.mkdir(parents=True, exist_ok=True)
    dest = folder / file.filename
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    return str(dest)


def _exam_dict(e: models.Examination) -> dict:
    return {
        "id": e.id,
        "name": e.name,
        "subject": e.subject,
        "class_name": e.class_name or "",
        "section": e.section or "",
        "exam_date": e.exam_date or "",
        "total_marks": e.total_marks,
        "q_paper_path": e.q_paper_path,
        "ref_answer_path": e.ref_answer_path,
        "created_at": e.created_at.isoformat(),
        "student_count": len(e.students),
        "students_evaluated": sum(1 for s in e.students if s.result and s.result.approved),
    }


@router.post("")
async def create_examination(
    name: str = Form(...),
    subject: str = Form(...),
    class_name: str = Form(""),
    section: str = Form(""),
    exam_date: str = Form(""),
    total_marks: float = Form(100),
    question_paper: UploadFile = File(None),
    reference_answer: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exam = models.Examination(
        teacher_id=current_user.id,
        name=name, subject=subject,
        class_name=class_name, section=section,
        exam_date=exam_date, total_marks=total_marks,
    )
    db.add(exam); db.commit(); db.refresh(exam)

    folder = UPLOAD_BASE / str(current_user.id) / str(exam.id)

    if question_paper and question_paper.filename:
        ext = pathlib.Path(question_paper.filename).suffix.lower()
        if ext not in ALLOWED_Q_PAPER:
            raise HTTPException(400, f"Question paper must be one of {ALLOWED_Q_PAPER}")
        exam.q_paper_path = _save_upload(question_paper, folder / "q_paper")
        db.commit()

    if reference_answer and reference_answer.filename:
        ext = pathlib.Path(reference_answer.filename).suffix.lower()
        if ext not in ALLOWED_REF_ANSWER:
            raise HTTPException(400, f"Reference answer must be PDF or DOCX.")
        exam.ref_answer_path = _save_upload(reference_answer, folder / "ref_answer")
        db.commit()

    db.refresh(exam)
    return _exam_dict(exam)


@router.get("")
def list_examinations(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exams = db.query(models.Examination).filter(
        models.Examination.teacher_id == current_user.id
    ).order_by(models.Examination.created_at.desc()).all()
    return [_exam_dict(e) for e in exams]


@router.get("/{exam_id}")
def get_examination(
    exam_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exam = db.query(models.Examination).filter(
        models.Examination.id == exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(404, "Examination not found.")
    return _exam_dict(exam)


@router.delete("/{exam_id}")
def delete_examination(
    exam_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exam = db.query(models.Examination).filter(
        models.Examination.id == exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(404, "Examination not found.")
    db.delete(exam); db.commit()
    return {"message": "Examination deleted."}


@router.post("/{exam_id}/students")
async def add_student(
    exam_id: int,
    student_name: str = Form(...),
    roll_number: str = Form(""),
    class_name: str = Form(""),
    section: str = Form(""),
    answer_sheet: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exam = db.query(models.Examination).filter(
        models.Examination.id == exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(404, "Examination not found.")

    ext = pathlib.Path(answer_sheet.filename).suffix.lower()
    if ext not in ALLOWED_ANSWER_SHEET:
        raise HTTPException(400, "Answer sheet must be PDF or DOCX.")

    student = models.Student(
        exam_id=exam_id,
        name=student_name, roll_number=roll_number,
        class_name=class_name or exam.class_name,
        section=section or exam.section,
    )
    db.add(student); db.commit(); db.refresh(student)

    folder = UPLOAD_BASE / str(current_user.id) / str(exam_id) / "students" / str(student.id)
    student.answer_sheet_path = _save_upload(answer_sheet, folder)
    db.commit(); db.refresh(student)

    return {
        "id": student.id,
        "name": student.name,
        "roll_number": student.roll_number,
        "class_name": student.class_name,
        "section": student.section,
        "answer_sheet_path": student.answer_sheet_path,
        "evaluated": student.result is not None,
    }


@router.get("/{exam_id}/students")
def list_students(
    exam_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    exam = db.query(models.Examination).filter(
        models.Examination.id == exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(404, "Examination not found.")
    return [
        {
            "id": s.id,
            "name": s.name,
            "roll_number": s.roll_number,
            "class_name": s.class_name,
            "section": s.section,
            "evaluated": s.result is not None,
            "approved": s.result.approved if s.result else False,
            "ai_marks": s.result.ai_marks if s.result else None,
            "teacher_marks": s.result.teacher_marks if s.result else None,
        }
        for s in exam.students
    ]
