from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime,
    ForeignKey, Text, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from database import Base


class UserRole(str, enum.Enum):
    admin = "admin"
    faculty = "faculty"


class AttendanceStatus(str, enum.Enum):
    present = "present"
    absent = "absent"


# ---------------------------------------------------------------------------
# Organisation (College)
# ---------------------------------------------------------------------------

class Organisation(Base):
    __tablename__ = "organisations"

    id           = Column(Integer, primary_key=True, index=True)
    name         = Column(String(255), nullable=False)
    address      = Column(Text)
    contact      = Column(String(100))
    email        = Column(String(255), unique=True, nullable=False)
    join_code    = Column(String(16), unique=True, nullable=False)  # student mobile-app join code
    created_at   = Column(DateTime(timezone=True), server_default=func.now())

    users        = relationship("User", back_populates="organisation", cascade="all, delete-orphan")
    cameras      = relationship("Camera", back_populates="organisation", cascade="all, delete-orphan")
    students     = relationship("Student", back_populates="organisation", cascade="all, delete-orphan")
    classrooms   = relationship("Classroom", back_populates="organisation", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# User (Admin / Faculty)
# ---------------------------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id              = Column(Integer, primary_key=True, index=True)
    organisation_id = Column(Integer, ForeignKey("organisations.id"), nullable=False)
    name            = Column(String(255), nullable=False)
    email           = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role            = Column(SAEnum(UserRole), nullable=False, default=UserRole.faculty)
    is_active       = Column(Boolean, default=True)
    faculty_code    = Column(String(16), unique=True, nullable=True)  # student enrolment code
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

    organisation    = relationship("Organisation", back_populates="users")
    sessions        = relationship("AttendanceSession", back_populates="faculty", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# Classroom
# ---------------------------------------------------------------------------

class Classroom(Base):
    __tablename__ = "classrooms"

    id              = Column(Integer, primary_key=True, index=True)
    organisation_id = Column(Integer, ForeignKey("organisations.id"), nullable=False)
    name            = Column(String(100), nullable=False)   # e.g. "Room 301"
    building        = Column(String(100))
    floor           = Column(String(50))
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

    organisation    = relationship("Organisation", back_populates="classrooms")
    cameras         = relationship("Camera", back_populates="classroom")
    sessions        = relationship("AttendanceSession", back_populates="classroom")


# ---------------------------------------------------------------------------
# Camera
# ---------------------------------------------------------------------------

class Camera(Base):
    __tablename__ = "cameras"

    id              = Column(Integer, primary_key=True, index=True)
    organisation_id = Column(Integer, ForeignKey("organisations.id"), nullable=False)
    classroom_id    = Column(Integer, ForeignKey("classrooms.id"), nullable=True)
    label           = Column(String(100), nullable=False)   # "Front CCTV", "Back CCTV"
    rtsp_url        = Column(String(512), nullable=False)
    is_active       = Column(Boolean, default=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

    organisation    = relationship("Organisation", back_populates="cameras")
    classroom       = relationship("Classroom", back_populates="cameras")


# ---------------------------------------------------------------------------
# Student
# ---------------------------------------------------------------------------

class Student(Base):
    __tablename__ = "students"

    id              = Column(Integer, primary_key=True, index=True)
    organisation_id = Column(Integer, ForeignKey("organisations.id"), nullable=False)
    name            = Column(String(255), nullable=False)
    roll_number     = Column(String(50), nullable=False)
    email           = Column(String(255))
    mobile_uid      = Column(String(128), unique=True, nullable=True)   # set by mobile app on enrol
    embedding_path  = Column(String(512), nullable=True)                # path to stored .npy embedding
    face_dir        = Column(String(512), nullable=True)                # path to faces/<name>/ folder
    is_enrolled     = Column(Boolean, default=False)                    # True once mobile app uploads face
    enrolled_at     = Column(DateTime(timezone=True), nullable=True)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

    organisation    = relationship("Organisation", back_populates="students")
    records         = relationship("AttendanceRecord", back_populates="student")


# ---------------------------------------------------------------------------
# Attendance Session
# ---------------------------------------------------------------------------

class AttendanceSession(Base):
    __tablename__ = "attendance_sessions"

    id              = Column(Integer, primary_key=True, index=True)
    faculty_id      = Column(Integer, ForeignKey("users.id"), nullable=False)
    classroom_id    = Column(Integer, ForeignKey("classrooms.id"), nullable=False)
    subject         = Column(String(255), nullable=True)
    started_at      = Column(DateTime(timezone=True), server_default=func.now())
    ended_at        = Column(DateTime(timezone=True), nullable=True)
    is_active       = Column(Boolean, default=True)

    faculty         = relationship("User", back_populates="sessions")
                          # type: ignore
    classroom       = relationship("Classroom", back_populates="sessions")
    records         = relationship("AttendanceRecord", back_populates="session", cascade="all, delete-orphan")


# ---------------------------------------------------------------------------
# Attendance Record (per student per session)
# ---------------------------------------------------------------------------

class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id              = Column(Integer, primary_key=True, index=True)
    session_id      = Column(Integer, ForeignKey("attendance_sessions.id"), nullable=False)
    student_id      = Column(Integer, ForeignKey("students.id"), nullable=False)
    status          = Column(SAEnum(AttendanceStatus), default=AttendanceStatus.present)
    confidence      = Column(Float, nullable=True)      # cosine similarity at time of detection
    detected_at     = Column(DateTime(timezone=True), server_default=func.now())

    session         = relationship("AttendanceSession", back_populates="records")
    student         = relationship("Student", back_populates="records")
