"""
Auth routes: register, login (email+password), Google OAuth, get current user.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from datetime import datetime, timedelta
from database import get_db
import models, auth

router = APIRouter(prefix="/auth", tags=["auth"])

TRIAL_DAYS = 30


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    institution: str = ""


class LoginRequest(BaseModel):
    email: str
    password: str


class GoogleLoginRequest(BaseModel):
    id_token: str


def _create_trial(db: Session, user: models.User):
    trial = models.FreeTrial(
        user_id=user.id,
        activated_at=datetime.utcnow(),
        expires_at=datetime.utcnow() + timedelta(days=TRIAL_DAYS),
        is_active=True,
    )
    db.add(trial)
    db.commit()


def _user_response(user: models.User, token: str):
    trial = user.trial
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "institution": user.institution or "",
            "profile_pic": user.profile_pic or "",
            "trial_active": trial.is_active if trial else False,
            "trial_expires": trial.expires_at.isoformat() if trial else None,
        },
    }


@router.post("/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    # Check duplicate
    existing = db.query(models.User).filter(models.User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    # Create user
    user = models.User(
        email=email,
        name=req.name.strip(),
        hashed_password=auth.hash_password(req.password),
        institution=req.institution.strip(),
        role="teacher",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    _create_trial(db, user)
    db.refresh(user)
    token = auth.create_access_token(user.id)
    return _user_response(user, token)


@router.post("/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    email = req.email.strip().lower()
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not user.hashed_password:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not auth.verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = auth.create_access_token(user.id)
    return _user_response(user, token)


@router.post("/google")
def google_login(req: GoogleLoginRequest, db: Session = Depends(get_db)):
    claims = auth.verify_google_token(req.id_token)
    email = claims.get("email", "").strip().lower()
    google_id = claims.get("sub", "")
    name = claims.get("name", email.split("@")[0])
    pic = claims.get("picture", "")

    # Find by google_id or email
    user = db.query(models.User).filter(
        (models.User.google_id == google_id) | (models.User.email == email)
    ).first()

    if user:
        # Update google_id if missing
        if not user.google_id:
            user.google_id = google_id
        if not user.profile_pic and pic:
            user.profile_pic = pic
        db.commit()
    else:
        # Check trial uniqueness (email normalized)
        user = models.User(
            email=email,
            name=name,
            google_id=google_id,
            profile_pic=pic,
            role="teacher",
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        _create_trial(db, user)

    db.refresh(user)
    token = auth.create_access_token(user.id)
    return _user_response(user, token)


@router.get("/me")
def me(current_user: models.User = Depends(auth.get_current_user)):
    trial = current_user.trial
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "institution": current_user.institution or "",
        "profile_pic": current_user.profile_pic or "",
        "trial_active": trial.is_active if trial else False,
        "trial_expires": trial.expires_at.isoformat() if trial else None,
    }


@router.put("/profile")
def update_profile(
    name: str = "",
    institution: str = "",
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if name:
        current_user.name = name
    if institution:
        current_user.institution = institution
    db.commit()
    return {"message": "Profile updated."}


@router.put("/password")
def change_password(
    current_password: str,
    new_password: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    if not current_user.hashed_password:
        raise HTTPException(status_code=400, detail="Password login not enabled for this account.")
    if not auth.verify_password(current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters.")
    current_user.hashed_password = auth.hash_password(new_password)
    db.commit()
    return {"message": "Password updated."}
