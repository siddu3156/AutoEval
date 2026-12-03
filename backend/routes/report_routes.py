"""
PDF report generation route.
"""
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from database import get_db
import models, auth

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("/{eval_id}/pdf")
def download_pdf_report(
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

    student = result.student
    final_marks = result.teacher_marks if result.teacher_marks is not None else result.ai_marks
    pct = (final_marks / exam.total_marks * 100) if exam.total_marks else 0

    buf = _build_pdf(result, student, exam, final_marks, pct, current_user)
    fname = f"AutoEval_Report_{student.name.replace(' ', '_')}_{student.roll_number or 'NA'}.pdf"
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f'attachment; filename="{fname}"'})


def _build_pdf(result, student, exam, final_marks, pct, teacher) -> io.BytesIO:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer,
                                    Table, TableStyle, HRFlowable)
    from reportlab.lib.enums import TA_CENTER, TA_LEFT

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4,
                            topMargin=2*cm, bottomMargin=2*cm,
                            leftMargin=2*cm, rightMargin=2*cm)

    styles = getSampleStyleSheet()
    BLUE = colors.HexColor("#2563A6")
    LIGHT_BLUE = colors.HexColor("#EBF2FB")
    DARK = colors.HexColor("#263238")
    GREY = colors.HexColor("#64748B")

    title_style = ParagraphStyle("title", fontSize=20, textColor=BLUE, alignment=TA_CENTER, fontName="Helvetica-Bold", spaceAfter=4)
    sub_style = ParagraphStyle("sub", fontSize=10, textColor=GREY, alignment=TA_CENTER, spaceAfter=20)
    heading_style = ParagraphStyle("heading", fontSize=12, textColor=BLUE, fontName="Helvetica-Bold", spaceBefore=14, spaceAfter=6)
    body_style = ParagraphStyle("body", fontSize=10, textColor=DARK, spaceAfter=4, leading=15)
    label_style = ParagraphStyle("label", fontSize=9, textColor=GREY, spaceAfter=2)

    story = []

    # Header
    story.append(Paragraph("AutoEval", title_style))
    story.append(Paragraph("Examination Evaluation Report", sub_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=BLUE))
    story.append(Spacer(1, 0.4*cm))

    # Exam + Student details table
    details_data = [
        ["Examination Name", exam.name, "Student Name", student.name],
        ["Subject", exam.subject, "Roll Number", student.roll_number or "—"],
        ["Class", exam.class_name or "—", "Section", student.section or "—"],
        ["Date", exam.exam_date or "—", "Evaluated By", teacher.name],
    ]
    t = Table(details_data, colWidths=[4*cm, 7*cm, 4*cm, 5*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), LIGHT_BLUE),
        ("BACKGROUND", (2, 0), (2, -1), LIGHT_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, -1), DARK),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(t)
    story.append(Spacer(1, 0.6*cm))

    # Marks summary
    story.append(Paragraph("Evaluation Summary", heading_style))
    marks_status = "Approved" if result.approved else "Pending Teacher Approval"
    marks_data = [
        ["Total Marks", str(exam.total_marks), "AI Suggested Marks", str(result.ai_marks)],
        ["Final Marks", str(final_marks), "Percentage", f"{pct:.1f}%"],
        ["Status", marks_status, "Result", "Pass" if pct >= 35 else "Fail"],
    ]
    t2 = Table(marks_data, colWidths=[4*cm, 4*cm, 6*cm, 6*cm])
    t2.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), LIGHT_BLUE),
        ("BACKGROUND", (2, 0), (2, -1), LIGHT_BLUE),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
        ("PADDING", (0, 0), (-1, -1), 6),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
    ]))
    story.append(t2)
    story.append(Spacer(1, 0.6*cm))

    # AI Evaluation
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")))
    story.append(Paragraph("AI Evaluation Feedback", heading_style))

    for label, value in [
        ("Correct Answers / Strong Points", result.correct_points),
        ("Missing Important Points", result.missing_points),
        ("Incorrect or Incomplete Answers", result.incorrect_points),
        ("Diagram Evaluation", result.diagram_feedback),
        ("Suggestions for Improvement", result.suggestions),
    ]:
        story.append(Paragraph(label, label_style))
        story.append(Paragraph(value or "—", body_style))

    # Teacher Feedback
    if result.teacher_feedback:
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")))
        story.append(Paragraph("Teacher Feedback", heading_style))
        story.append(Paragraph(result.teacher_feedback, body_style))

    # Footer note
    story.append(Spacer(1, 1*cm))
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E5E7EB")))
    story.append(Paragraph(
        "This report was generated by AutoEval. Final marks are set by the teacher.",
        ParagraphStyle("footer", fontSize=8, textColor=GREY, alignment=TA_CENTER, spaceBefore=8)
    ))

    doc.build(story)
    buf.seek(0)
    return buf
