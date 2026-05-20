from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import secrets

from database import get_db
import models, schemas
from auth import hash_password, require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


def _gen_code(length=8):
    return secrets.token_hex(length // 2).upper()


# ---------------------------------------------------------------------------
# Organisation overview
# ---------------------------------------------------------------------------

@router.get("/organisations", response_model=List[schemas.OrganisationOut])
def list_organisations(
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    orgs = db.query(models.Organisation).all()
    result = []
    for org in orgs:
        student_count = db.query(models.Student).filter_by(organisation_id=org.id).count()
        camera_count  = db.query(models.Camera).filter_by(organisation_id=org.id).count()
        out = schemas.OrganisationOut.model_validate(org)
        out.student_count = student_count
        out.camera_count  = camera_count
        result.append(out)
    return result


@router.get("/dashboard")
def admin_dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    org_id = current_user.organisation_id
    return {
        "total_students":  db.query(models.Student).filter_by(organisation_id=org_id).count(),
        "enrolled_students": db.query(models.Student).filter_by(organisation_id=org_id, is_enrolled=True).count(),
        "total_cameras":   db.query(models.Camera).filter_by(organisation_id=org_id).count(),
        "total_classrooms": db.query(models.Classroom).filter_by(organisation_id=org_id).count(),
        "total_faculty":   db.query(models.User).filter_by(organisation_id=org_id, role=models.UserRole.faculty).count(),
        "total_sessions":  db.query(models.AttendanceSession).join(models.User).filter(
            models.User.organisation_id == org_id
        ).count(),
    }


# ---------------------------------------------------------------------------
# Faculty management
# ---------------------------------------------------------------------------

@router.post("/faculty", response_model=schemas.UserOut)
def create_faculty(
    payload: schemas.FacultyCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    if db.query(models.User).filter_by(email=payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        organisation_id=current_user.organisation_id,
        name=payload.name,
        email=payload.email,
        hashed_password=hash_password(payload.password),
        role=models.UserRole.faculty,
        faculty_code=_gen_code(8),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/faculty", response_model=List[schemas.UserOut])
def list_faculty(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    return db.query(models.User).filter_by(
        organisation_id=current_user.organisation_id,
        role=models.UserRole.faculty
    ).all()


@router.delete("/faculty/{user_id}")
def delete_faculty(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter_by(id=user_id, organisation_id=current_user.organisation_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Faculty not found")
    db.delete(user)
    db.commit()
    return {"detail": "Deleted"}


# ---------------------------------------------------------------------------
# Classroom management
# ---------------------------------------------------------------------------

@router.post("/classrooms", response_model=schemas.ClassroomOut)
def create_classroom(
    payload: schemas.ClassroomCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    classroom = models.Classroom(
        organisation_id=current_user.organisation_id,
        **payload.model_dump()
    )
    db.add(classroom)
    db.commit()
    db.refresh(classroom)
    out = schemas.ClassroomOut.model_validate(classroom)
    out.camera_count = 0
    return out


@router.get("/classrooms", response_model=List[schemas.ClassroomOut])
def list_classrooms(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    classrooms = db.query(models.Classroom).filter_by(organisation_id=current_user.organisation_id).all()
    result = []
    for c in classrooms:
        out = schemas.ClassroomOut.model_validate(c)
        out.camera_count = db.query(models.Camera).filter_by(classroom_id=c.id).count()
        result.append(out)
    return result


@router.delete("/classrooms/{classroom_id}")
def delete_classroom(
    classroom_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    classroom = db.query(models.Classroom).filter_by(
        id=classroom_id, organisation_id=current_user.organisation_id
    ).first()
    if not classroom:
        raise HTTPException(status_code=404, detail="Classroom not found")
    db.delete(classroom)
    db.commit()
    return {"detail": "Deleted"}


# ---------------------------------------------------------------------------
# Camera management
# ---------------------------------------------------------------------------

@router.post("/cameras", response_model=schemas.CameraOut)
def add_camera(
    payload: schemas.CameraCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    camera = models.Camera(
        organisation_id=current_user.organisation_id,
        **payload.model_dump()
    )
    db.add(camera)
    db.commit()
    db.refresh(camera)
    return camera


@router.get("/cameras", response_model=List[schemas.CameraOut])
def list_cameras(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    return db.query(models.Camera).filter_by(organisation_id=current_user.organisation_id).all()


@router.put("/cameras/{camera_id}", response_model=schemas.CameraOut)
def update_camera(
    camera_id: int,
    payload: schemas.CameraCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    camera = db.query(models.Camera).filter_by(id=camera_id, organisation_id=current_user.organisation_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(camera, k, v)
    db.commit()
    db.refresh(camera)
    return camera


@router.delete("/cameras/{camera_id}")
def delete_camera(
    camera_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    camera = db.query(models.Camera).filter_by(id=camera_id, organisation_id=current_user.organisation_id).first()
    if not camera:
        raise HTTPException(status_code=404, detail="Camera not found")
    db.delete(camera)
    db.commit()
    return {"detail": "Deleted"}


# ---------------------------------------------------------------------------
# Students (read-only for admin; written by mobile app)
# ---------------------------------------------------------------------------

@router.get("/students", response_model=List[schemas.StudentOut])
def list_students(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(require_admin),
):
    return db.query(models.Student).filter_by(organisation_id=current_user.organisation_id).all()
