from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import os

from database import get_db
import models, schemas
from auth import require_faculty
import fras_engine

router = APIRouter(prefix="/sessions", tags=["sessions"])

FACES_BASE_DIR = os.getenv("FACES_BASE_DIR", "./faces")


# ---------------------------------------------------------------------------
# Start a session
# ---------------------------------------------------------------------------

@router.post("/start", response_model=schemas.SessionOut)
def start_session(
    payload: schemas.SessionCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_faculty),
):
    # Check classroom belongs to same org
    classroom = db.query(models.Classroom).filter_by(
        id=payload.classroom_id,
        organisation_id=current_user.organisation_id
    ).first()
    if not classroom:
        raise HTTPException(status_code=404, detail="Classroom not found")

    # Prevent duplicate active sessions in the same classroom
    existing = db.query(models.AttendanceSession).filter_by(
        classroom_id=payload.classroom_id, is_active=True
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="An active session already exists for this classroom")

    session = models.AttendanceSession(
        faculty_id=current_user.id,
        classroom_id=payload.classroom_id,
        subject=payload.subject,
        is_active=True,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    # Get cameras for this classroom
    cameras = db.query(models.Camera).filter_by(
        classroom_id=payload.classroom_id, is_active=True
    ).all()
    rtsp_urls = [c.rtsp_url for c in cameras]

    if not rtsp_urls:
        # Session created but no cameras — still valid, engine just won't detect
        return session

    # Build student registry for this org
    students = db.query(models.Student).filter_by(
        organisation_id=current_user.organisation_id,
        is_enrolled=True,
    ).all()

    registry = fras_engine.build_registry_for_session(students, FACES_BASE_DIR)

    # Callback writes attendance records
    def on_recognised(student_id: int, confidence: float, detected_at: datetime):
        new_db = next(get_db())
        try:
            # Idempotent — skip if already recorded for this session
            existing_record = new_db.query(models.AttendanceRecord).filter_by(
                session_id=session.id, student_id=student_id
            ).first()
            if existing_record:
                return
            record = models.AttendanceRecord(
                session_id=session.id,
                student_id=student_id,
                status=models.AttendanceStatus.present,
                confidence=confidence,
                detected_at=detected_at,
            )
            new_db.add(record)
            new_db.commit()
        finally:
            new_db.close()

    fras_engine.start_session_worker(session.id, rtsp_urls, registry, on_recognised)

    return session


# ---------------------------------------------------------------------------
# Stop a session
# ---------------------------------------------------------------------------

@router.post("/{session_id}/stop", response_model=schemas.SessionOut)
def stop_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_faculty),
):
    session = db.query(models.AttendanceSession).filter_by(id=session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.faculty_id != current_user.id and current_user.role != models.UserRole.admin:
        raise HTTPException(status_code=403, detail="Not authorised")
    if not session.is_active:
        raise HTTPException(status_code=400, detail="Session already ended")

    fras_engine.stop_session_worker(session_id)

    session.is_active = False
    session.ended_at = datetime.utcnow()
    db.commit()
    db.refresh(session)
    return session


# ---------------------------------------------------------------------------
# Engine status (live stats for faculty UI)
# ---------------------------------------------------------------------------

@router.get("/{session_id}/status", response_model=schemas.EngineStatus)
def session_status(
    session_id: int,
    _: models.User = Depends(require_faculty),
):
    status = fras_engine.get_worker_status(session_id)
    if not status:
        return schemas.EngineStatus(
            session_id=session_id,
            is_running=False,
            detected_faces=0,
            recognised_faces=0,
            last_updated=None,
        )
    return schemas.EngineStatus(**status)


# ---------------------------------------------------------------------------
# List faculty's own sessions
# ---------------------------------------------------------------------------

@router.get("/my", response_model=List[schemas.SessionOut])
def my_sessions(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_faculty),
):
    return db.query(models.AttendanceSession).filter_by(
        faculty_id=current_user.id
    ).order_by(models.AttendanceSession.started_at.desc()).all()


# ---------------------------------------------------------------------------
# Attendance report for a session
# ---------------------------------------------------------------------------

@router.get("/{session_id}/report", response_model=schemas.AttendanceReportOut)
def session_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_faculty),
):
    session = db.query(models.AttendanceSession).filter_by(id=session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    records = db.query(models.AttendanceRecord).filter_by(session_id=session_id).all()
    record_out = []
    for r in records:
        student = db.query(models.Student).filter_by(id=r.student_id).first()
        record_out.append(schemas.AttendanceRecordOut(
            id=r.id,
            session_id=r.session_id,
            student_id=r.student_id,
            student_name=student.name if student else "Unknown",
            roll_number=student.roll_number if student else "",
            status=r.status,
            confidence=r.confidence,
            detected_at=r.detected_at,
        ))

    total = db.query(models.Student).filter_by(
        organisation_id=current_user.organisation_id, is_enrolled=True
    ).count()
    present = len([r for r in record_out if r.status == models.AttendanceStatus.present])

    return schemas.AttendanceReportOut(
        session=schemas.SessionOut.model_validate(session),
        classroom_name=session.classroom.name if session.classroom else "",
        faculty_name=session.faculty.name if session.faculty else "",
        records=record_out,
        total_students=total,
        present_count=present,
        absent_count=total - present,
    )
