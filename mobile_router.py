"""
mobile_router.py
----------------
Endpoints consumed by the student mobile app.
Students:
  1. Enrol using organisation join_code + faculty_code
  2. Upload face photos (stored as files, embedding cached as .npy)
  3. Check enrolment status
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
import os, shutil, secrets
from datetime import datetime

from database import get_db
import models

router = APIRouter(prefix="/mobile", tags=["mobile"])

FACES_BASE_DIR = os.getenv("FACES_BASE_DIR", "./faces")
SUPPORTED_EXT  = {".jpg", ".jpeg", ".png", ".webp"}


def _student_face_dir(org_id: int, student_id: int) -> str:
    path = os.path.join(FACES_BASE_DIR, str(org_id), str(student_id))
    os.makedirs(path, exist_ok=True)
    return path


# ---------------------------------------------------------------------------
# Enrol student
# ---------------------------------------------------------------------------

@router.post("/enrol")
def enrol_student(
    join_code: str = Form(...),       # org join code
    name: str = Form(...),
    roll_number: str = Form(...),
    email: str = Form(None),
    mobile_uid: str = Form(...),      # unique device/user ID from mobile app
    db: Session = Depends(get_db),
):
    org = db.query(models.Organisation).filter_by(join_code=join_code.upper()).first()
    if not org:
        raise HTTPException(status_code=404, detail="Invalid join code")

    # Idempotent re-enrol
    student = db.query(models.Student).filter_by(mobile_uid=mobile_uid).first()
    if student:
        return {"student_id": student.id, "status": "already_enrolled"}

    student = models.Student(
        organisation_id=org.id,
        name=name,
        roll_number=roll_number,
        email=email,
        mobile_uid=mobile_uid,
        is_enrolled=False,
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    return {"student_id": student.id, "organisation": org.name}


# ---------------------------------------------------------------------------
# Upload face photos
# ---------------------------------------------------------------------------

@router.post("/upload-faces/{student_id}")
def upload_faces(
    student_id: int,
    mobile_uid: str = Form(...),
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    student = db.query(models.Student).filter_by(id=student_id, mobile_uid=mobile_uid).first()
    if not student:
        raise HTTPException(status_code=403, detail="Student not found or UID mismatch")

    face_dir = _student_face_dir(student.organisation_id, student.id)
    saved = 0

    for upload in files:
        ext = os.path.splitext(upload.filename)[1].lower()
        if ext not in SUPPORTED_EXT:
            continue
        dest = os.path.join(face_dir, f"{secrets.token_hex(6)}{ext}")
        with open(dest, "wb") as f:
            shutil.copyfileobj(upload.file, f)
        saved += 1

    if saved > 0:
        emb_path = os.path.join(face_dir, "embedding.npy")
        student.face_dir       = face_dir
        student.embedding_path = emb_path
        student.is_enrolled    = True
        student.enrolled_at    = datetime.utcnow()
        # Invalidate cached embedding so it's recomputed next session
        if os.path.isfile(emb_path):
            os.remove(emb_path)
        db.commit()

    return {"saved_photos": saved, "is_enrolled": student.is_enrolled}


# ---------------------------------------------------------------------------
# Status check
# ---------------------------------------------------------------------------

@router.get("/status/{mobile_uid}")
def student_status(mobile_uid: str, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter_by(mobile_uid=mobile_uid).first()
    if not student:
        raise HTTPException(status_code=404, detail="Not found")
    return {
        "student_id":  student.id,
        "name":        student.name,
        "roll_number": student.roll_number,
        "is_enrolled": student.is_enrolled,
        "enrolled_at": student.enrolled_at,
    }
