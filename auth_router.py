from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
import secrets

from database import get_db
import models, schemas
from auth import (
    hash_password, verify_password, create_access_token,
    get_current_user
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _gen_code(length=8):
    return secrets.token_hex(length // 2).upper()


@router.post("/register-admin", response_model=schemas.Token)
def register_admin(payload: schemas.AdminRegisterRequest, db: Session = Depends(get_db)):
    """First-time registration: creates an Organisation + Admin user together."""
    if db.query(models.User).filter(models.User.email == payload.admin_email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    if db.query(models.Organisation).filter(models.Organisation.email == payload.org_email).first():
        raise HTTPException(status_code=400, detail="Organisation email already registered")

    org = models.Organisation(
        name=payload.org_name,
        address=payload.org_address,
        contact=payload.org_contact,
        email=payload.org_email,
        join_code=_gen_code(8),
    )
    db.add(org)
    db.flush()

    user = models.User(
        organisation_id=org.id,
        name=payload.admin_name,
        email=payload.admin_email,
        hashed_password=hash_password(payload.admin_password),
        role=models.UserRole.admin,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": user.id})
    return schemas.Token(
        access_token=token,
        token_type="bearer",
        role=user.role,
        user_id=user.id,
        name=user.name,
        organisation_id=user.organisation_id,
    )


@router.post("/login", response_model=schemas.Token)
def login(payload: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")

    token = create_access_token({"sub": user.id})
    return schemas.Token(
        access_token=token,
        token_type="bearer",
        role=user.role,
        user_id=user.id,
        name=user.name,
        organisation_id=user.organisation_id,
    )


@router.get("/me", response_model=schemas.UserOut)
def me(current_user: models.User = Depends(get_current_user)):
    return current_user
