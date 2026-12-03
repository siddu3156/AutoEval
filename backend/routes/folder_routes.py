"""
Folder and history management routes.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
import models, auth

router = APIRouter(prefix="/folders", tags=["folders"])


def _folder_dict(f: models.Folder) -> dict:
    return {
        "id": f.id,
        "name": f.name,
        "subject": f.subject or "",
        "class_name": f.class_name or "",
        "section": f.section or "",
        "created_at": f.created_at.isoformat(),
        "record_count": len(f.records),
    }


class CreateFolderRequest(BaseModel):
    name: str
    subject: str = ""
    class_name: str = ""
    section: str = ""


class RenameFolderRequest(BaseModel):
    name: str


class AddRecordRequest(BaseModel):
    eval_id: int


@router.get("")
def list_folders(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folders = db.query(models.Folder).filter(
        models.Folder.teacher_id == current_user.id
    ).order_by(models.Folder.created_at.desc()).all()
    return [_folder_dict(f) for f in folders]


@router.post("")
def create_folder(
    req: CreateFolderRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = models.Folder(
        teacher_id=current_user.id,
        name=req.name, subject=req.subject,
        class_name=req.class_name, section=req.section,
    )
    db.add(folder); db.commit(); db.refresh(folder)
    return _folder_dict(folder)


@router.put("/{folder_id}")
def rename_folder(
    folder_id: int,
    req: RenameFolderRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = db.query(models.Folder).filter(
        models.Folder.id == folder_id,
        models.Folder.teacher_id == current_user.id,
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found.")
    folder.name = req.name
    db.commit(); db.refresh(folder)
    return _folder_dict(folder)


@router.delete("/{folder_id}")
def delete_folder(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = db.query(models.Folder).filter(
        models.Folder.id == folder_id,
        models.Folder.teacher_id == current_user.id,
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found.")
    db.delete(folder); db.commit()
    return {"message": "Folder deleted."}


@router.get("/{folder_id}/records")
def list_records(
    folder_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = db.query(models.Folder).filter(
        models.Folder.id == folder_id,
        models.Folder.teacher_id == current_user.id,
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found.")
    records = []
    for rec in folder.records:
        r = rec.evaluation
        if not r:
            continue
        s = r.student
        e = db.query(models.Examination).get(r.exam_id)
        records.append({
            "record_id": rec.id,
            "eval_id": r.id,
            "student_name": s.name if s else "—",
            "roll_number": s.roll_number if s else "—",
            "class_name": s.class_name if s else "—",
            "section": s.section if s else "—",
            "exam_name": e.name if e else "—",
            "subject": e.subject if e else "—",
            "total_marks": e.total_marks if e else 0,
            "ai_marks": r.ai_marks,
            "teacher_marks": r.teacher_marks,
            "approved": r.approved,
            "added_at": rec.added_at.isoformat(),
        })
    return records


@router.post("/{folder_id}/records")
def add_record(
    folder_id: int,
    req: AddRecordRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = db.query(models.Folder).filter(
        models.Folder.id == folder_id,
        models.Folder.teacher_id == current_user.id,
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found.")
    # Verify eval belongs to this teacher
    result = db.query(models.EvaluationResult).get(req.eval_id)
    if not result:
        raise HTTPException(404, "Evaluation not found.")
    exam = db.query(models.Examination).filter(
        models.Examination.id == result.exam_id,
        models.Examination.teacher_id == current_user.id,
    ).first()
    if not exam:
        raise HTTPException(403, "Access denied.")
    # Prevent duplicates
    existing = db.query(models.FolderRecord).filter(
        models.FolderRecord.folder_id == folder_id,
        models.FolderRecord.eval_id == req.eval_id,
    ).first()
    if existing:
        return {"message": "Record already in folder."}
    rec = models.FolderRecord(folder_id=folder_id, eval_id=req.eval_id)
    db.add(rec); db.commit()
    return {"message": "Record added to folder."}


@router.delete("/{folder_id}/records/{record_id}")
def delete_record(
    folder_id: int,
    record_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    folder = db.query(models.Folder).filter(
        models.Folder.id == folder_id,
        models.Folder.teacher_id == current_user.id,
    ).first()
    if not folder:
        raise HTTPException(404, "Folder not found.")
    rec = db.query(models.FolderRecord).filter(
        models.FolderRecord.id == record_id,
        models.FolderRecord.folder_id == folder_id,
    ).first()
    if not rec:
        raise HTTPException(404, "Record not found.")
    db.delete(rec); db.commit()
    return {"message": "Record deleted."}
