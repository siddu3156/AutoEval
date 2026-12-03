"""
SQLAlchemy ORM models for AutoEval.
"""
from sqlalchemy import (
    Column, Integer, String, Boolean, Float, DateTime,
    ForeignKey, Text
)
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    hashed_password = Column(String, nullable=True)   # None for Google-only users
    google_id = Column(String, unique=True, nullable=True)
    institution = Column(String, nullable=True)
    profile_pic = Column(String, nullable=True)
    role = Column(String, default="teacher")          # "teacher" | "admin"
    created_at = Column(DateTime, default=datetime.utcnow)

    trial = relationship("FreeTrial", back_populates="user", uselist=False)
    examinations = relationship("Examination", back_populates="teacher")
    folders = relationship("Folder", back_populates="teacher")


class FreeTrial(Base):
    __tablename__ = "free_trials"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    activated_at = Column(DateTime, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)

    user = relationship("User", back_populates="trial")


class Examination(Base):
    __tablename__ = "examinations"
    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    class_name = Column(String, nullable=True)
    section = Column(String, nullable=True)
    exam_date = Column(String, nullable=True)
    total_marks = Column(Float, default=100)
    q_paper_path = Column(String, nullable=True)
    ref_answer_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    teacher = relationship("User", back_populates="examinations")
    students = relationship("Student", back_populates="examination", cascade="all, delete-orphan")


class Student(Base):
    __tablename__ = "students"
    id = Column(Integer, primary_key=True, index=True)
    exam_id = Column(Integer, ForeignKey("examinations.id"), nullable=False)
    name = Column(String, nullable=False)
    roll_number = Column(String, nullable=True)
    class_name = Column(String, nullable=True)
    section = Column(String, nullable=True)
    answer_sheet_path = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    examination = relationship("Examination", back_populates="students")
    result = relationship("EvaluationResult", back_populates="student", uselist=False)


class EvaluationResult(Base):
    __tablename__ = "evaluation_results"
    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), unique=True, nullable=False)
    exam_id = Column(Integer, ForeignKey("examinations.id"), nullable=False)
    ocr_text = Column(Text, nullable=True)
    text_similarity = Column(Float, default=0.0)
    diagram_similarity = Column(Float, default=0.0)
    ai_marks = Column(Float, default=0.0)
    teacher_marks = Column(Float, nullable=True)
    approved = Column(Boolean, default=False)
    ai_feedback = Column(Text, nullable=True)
    teacher_feedback = Column(Text, nullable=True)
    correct_points = Column(Text, nullable=True)
    missing_points = Column(Text, nullable=True)
    incorrect_points = Column(Text, nullable=True)
    diagram_feedback = Column(Text, nullable=True)
    suggestions = Column(Text, nullable=True)
    text_img_b64 = Column(Text, nullable=True)
    diagram_img_b64 = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="result")


class Folder(Base):
    __tablename__ = "folders"
    id = Column(Integer, primary_key=True, index=True)
    teacher_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    subject = Column(String, nullable=True)
    class_name = Column(String, nullable=True)
    section = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    teacher = relationship("User", back_populates="folders")
    records = relationship("FolderRecord", back_populates="folder", cascade="all, delete-orphan")


class FolderRecord(Base):
    __tablename__ = "folder_records"
    id = Column(Integer, primary_key=True, index=True)
    folder_id = Column(Integer, ForeignKey("folders.id"), nullable=False)
    eval_id = Column(Integer, ForeignKey("evaluation_results.id"), nullable=False)
    added_at = Column(DateTime, default=datetime.utcnow)

    folder = relationship("Folder", back_populates="records")
    evaluation = relationship("EvaluationResult")
