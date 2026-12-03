"""
SQLAlchemy database setup for AutoEval.
Uses SQLite stored at backend/autoeval.db.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
import pathlib

DB_PATH = pathlib.Path(__file__).parent / "autoeval.db"
DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create all tables. Called once at startup."""
    from backend import models  # noqa: F401 — registers models with Base
    Base.metadata.create_all(bind=engine)
