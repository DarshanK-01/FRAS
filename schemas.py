from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from models import UserRole, AttendanceStatus


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

class Token(BaseModel):
    access_token: str
    token_type: str
    role: UserRole
    user_id: int
    name: str
    organisation_id: int


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# ---------------------------------------------------------------------------
# Organisation
# ---------------------------------------------------------------------------

class OrganisationCreate(BaseModel):
    name: str
    address: Optional[str] = None
    contact: Optional[str] = None
    email: EmailStr


class OrganisationOut(BaseModel):
    id: int
    name: str
    address: Optional[str]
    contact: Optional[str]
    email: str
    join_code: str
    created_at: datetime
    student_count: Optional[int] = 0
    camera_count: Optional[int] = 0

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.faculty
    organisation_id: int


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: UserRole
    is_active: bool
    faculty_code: Optional[str]
    organisation_id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Admin self-registration (creates org + admin user together)
class AdminRegisterRequest(BaseModel):
    # Organisation details
    org_name: str
    org_address: Optional[str] = None
    org_contact: Optional[str] = None
    org_email: EmailStr
    # Admin user details
    admin_name: str
    admin_email: EmailStr
    admin_password: str


# Faculty registration by admin
class FacultyCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


# ---------------------------------------------------------------------------
# Classroom
# ---------------------------------------------------------------------------

class ClassroomCreate(BaseModel):
    name: str
    building: Optional[str] = None
    floor: Optional[str] = None


class ClassroomOut(BaseModel):
    id: int
    organisation_id: int
    name: str
    building: Optional[str]
    floor: Optional[str]
    camera_count: Optional[int] = 0
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Camera
# ---------------------------------------------------------------------------

class CameraCreate(BaseModel):
    label: str
    rtsp_url: str
    classroom_id: Optional[int] = None


class CameraOut(BaseModel):
    id: int
    organisation_id: int
    classroom_id: Optional[int]
    label: str
    rtsp_url: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Student
# ---------------------------------------------------------------------------

class StudentOut(BaseModel):
    id: int
    organisation_id: int
    name: str
    roll_number: str
    email: Optional[str]
    is_enrolled: bool
    enrolled_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Attendance Session
# ---------------------------------------------------------------------------

class SessionCreate(BaseModel):
    classroom_id: int
    subject: Optional[str] = None


class SessionOut(BaseModel):
    id: int
    faculty_id: int
    classroom_id: int
    subject: Optional[str]
    started_at: datetime
    ended_at: Optional[datetime]
    is_active: bool

    class Config:
        from_attributes = True


# ---------------------------------------------------------------------------
# Attendance Record
# ---------------------------------------------------------------------------

class AttendanceRecordOut(BaseModel):
    id: int
    session_id: int
    student_id: int
    student_name: str
    roll_number: str
    status: AttendanceStatus
    confidence: Optional[float]
    detected_at: datetime

    class Config:
        from_attributes = True


class AttendanceReportOut(BaseModel):
    session: SessionOut
    classroom_name: str
    faculty_name: str
    records: List[AttendanceRecordOut]
    total_students: int
    present_count: int
    absent_count: int


# ---------------------------------------------------------------------------
# FRAS Engine Status
# ---------------------------------------------------------------------------

class EngineStatus(BaseModel):
    session_id: int
    is_running: bool
    detected_faces: int
    recognised_faces: int
    last_updated: Optional[datetime]
