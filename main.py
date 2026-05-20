# HOW TO RUN:
#   pip install -r requirements.txt
#   uvicorn main:app --host 0.0.0.0 --port 8000 --reload
#
# DEFAULT LOGINS:
#   Admin:   admin@fras.local / admin123
#   Faculty: create via admin panel -> Faculty page

import os, json, time, threading, random, string
from datetime import datetime, timedelta
from contextlib import asynccontextmanager
from typing import Optional, List, Dict

from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy import (create_engine, Column, Integer, String, Float,
                        Boolean, DateTime, ForeignKey, Text)
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship
from passlib.context import CryptContext
from jose import jwt, JWTError
from pydantic import BaseModel
import numpy as np

from test import FRASEngine

# -- Config -------------------------------------------------------------------
DATABASE_URL = "sqlite:///./fras.db"
SECRET_KEY   = "fras_dev_secret_2026"
ALGORITHM    = "HS256"
FACES_DIR    = os.path.join(os.path.dirname(os.path.abspath(__file__)), "faces")
os.makedirs(FACES_DIR, exist_ok=True)

# -- Database -----------------------------------------------------------------
db_engine    = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(bind=db_engine, autoflush=False, autocommit=False)
Base         = declarative_base()

class UserDB(Base):
    __tablename__ = "users"
    id        = Column(Integer, primary_key=True)
    name      = Column(String)
    email     = Column(String, unique=True, index=True)
    hashed_pw = Column(String)
    role      = Column(String)

class StudentDB(Base):
    __tablename__ = "students"
    id         = Column(Integer, primary_key=True)
    name       = Column(String)
    roll_no    = Column(String, unique=True, index=True)
    department = Column(String)
    embedding  = Column(Text)
    is_active  = Column(Boolean, default=True)

class CameraDB(Base):
    __tablename__ = "cameras"
    id        = Column(Integer, primary_key=True)
    name      = Column(String)
    location  = Column(String)
    rtsp_url  = Column(String)
    is_active = Column(Boolean, default=True)

class SessionDB(Base):
    __tablename__ = "sessions"
    id         = Column(Integer, primary_key=True)
    camera_id  = Column(Integer, ForeignKey("cameras.id"))
    faculty_id = Column(Integer, ForeignKey("users.id"))
    subject    = Column(String)
    section    = Column(String)
    started_at = Column(DateTime, default=datetime.utcnow)
    ended_at   = Column(DateTime, nullable=True)
    is_active  = Column(Boolean, default=True)

class AttendanceDB(Base):
    __tablename__ = "attendance"
    id          = Column(Integer, primary_key=True)
    session_id  = Column(Integer, ForeignKey("sessions.id"))
    student_id  = Column(Integer, ForeignKey("students.id"))
    detected_at = Column(DateTime, default=datetime.utcnow)
    confidence  = Column(Float)
    is_live     = Column(Boolean, default=True)
    student     = relationship("StudentDB")
    session     = relationship("SessionDB")

class ClassDB(Base):
    __tablename__ = "classes"
    id         = Column(Integer, primary_key=True)
    name       = Column(String)
    department = Column(String)
    subject    = Column(String)
    join_code  = Column(String, unique=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)

Base.metadata.create_all(bind=db_engine)

# -- Auth ---------------------------------------------------------------------
pwd_ctx = CryptContext(schemes=["bcrypt"], deprecated="auto")

def make_token(email: str, role: str) -> str:
    exp = datetime.utcnow() + timedelta(hours=12)
    return jwt.encode({"sub": email, "role": role, "exp": exp},
                      SECRET_KEY, algorithm=ALGORITHM)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# -- Engine singleton ---------------------------------------------------------
fras = FRASEngine(faces_dir=FACES_DIR)
active_sessions: Dict[int, dict] = {}

def sync_registry(db: Session):
    students = db.query(StudentDB).filter(StudentDB.is_active == True).all()
    for s in students:
        if s.embedding:
            emb = np.array(json.loads(s.embedding), dtype=np.float32)
            fras.add_to_registry(s.name, emb)
    print(f"[sync] {len(students)} student(s) loaded into registry.")

# -- Lifespan -----------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    db = SessionLocal()
    if not db.query(UserDB).filter(UserDB.role == "admin").first():
        db.add(UserDB(name="Admin", email="admin@fras.local",
                      hashed_pw=pwd_ctx.hash("admin123"), role="admin"))
        db.commit()
        print("[seed] admin@fras.local / admin123")
    db.close()
    print("[startup] Loading FRAS engine -- this takes ~20s first time...")
    fras.load()
    db = SessionLocal()
    sync_registry(db)
    db.close()
    print("[startup] Ready.")
    yield
    for ctx in active_sessions.values():
        ctx["stop"].set()
    fras.stop_stream()

app = FastAPI(title="FRAS", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

# -- Schemas ------------------------------------------------------------------
class LoginReq(BaseModel):
    email: str
    password: str
    role: str

class CameraReq(BaseModel):
    name: str
    location: str
    rtsp_url: str

class SessionStartReq(BaseModel):
    camera_id: int
    subject: str
    section: str

class FacultyReq(BaseModel):
    name: str
    email: str
    password: str

class ClassReq(BaseModel):
    name: str
    department: str
    subject: str

def generate_join_code(db: Session) -> str:
    """Always returns the fixed demo join code."""
    return "CS101A"

# -- Auth ---------------------------------------------------------------------
@app.post("/api/auth/login")
def login(req: LoginReq, db: Session = Depends(get_db)):
    user = db.query(UserDB).filter(UserDB.email == req.email).first()
    if not user or not pwd_ctx.verify(req.password, user.hashed_pw):
        raise HTTPException(401, "Wrong email or password")
    if user.role != req.role:
        raise HTTPException(403, f"This account is '{user.role}', not '{req.role}'")
    return {"access_token": make_token(user.email, user.role),
            "role": user.role, "name": user.name, "id": user.id}

# -- Cameras ------------------------------------------------------------------
@app.get("/api/admin/cameras")
def list_cameras(db: Session = Depends(get_db)):
    return [{"id": c.id, "name": c.name, "location": c.location,
             "rtsp_url": c.rtsp_url, "is_active": c.is_active,
             "status": "LIVE" if c.is_active else "OFFLINE"}
            for c in db.query(CameraDB).all()]

@app.post("/api/admin/cameras")
def add_camera(req: CameraReq, db: Session = Depends(get_db)):
    c = CameraDB(name=req.name, location=req.location, rtsp_url=req.rtsp_url)
    db.add(c); db.commit(); db.refresh(c)
    return {"id": c.id, "name": c.name, "location": c.location,
            "rtsp_url": c.rtsp_url, "is_active": c.is_active, "status": "LIVE"}

@app.delete("/api/admin/cameras/{cid}")
def del_camera(cid: int, db: Session = Depends(get_db)):
    c = db.query(CameraDB).filter(CameraDB.id == cid).first()
    if not c: raise HTTPException(404, "Camera not found")
    db.delete(c); db.commit()
    return {"ok": True}

@app.post("/api/admin/cameras/{cid}/test")
def test_camera(cid: int, db: Session = Depends(get_db)):
    c = db.query(CameraDB).filter(CameraDB.id == cid).first()
    if not c: raise HTTPException(404, "Camera not found")
    ok = fras.test_rtsp(c.rtsp_url, timeout=5)
    return {"ok": ok,
            "message": "Connected successfully" if ok
                       else "Could not connect -- check RTSP URL and network"}

# -- Students -----------------------------------------------------------------
@app.get("/api/admin/students")
def list_students(db: Session = Depends(get_db)):
    return [{"id": s.id, "name": s.name, "roll_no": s.roll_no,
             "department": s.department, "is_active": s.is_active,
             "enrolled": bool(s.embedding)}
            for s in db.query(StudentDB).all()]

@app.post("/api/admin/students")
async def enroll_student(
    name:       str              = Form(...),
    roll_no:    str              = Form(...),
    department: str              = Form(...),
    photos:     List[UploadFile] = File(...),
    db:         Session          = Depends(get_db),
):
    embeddings = []
    for photo in photos:
        raw = await photo.read()
        emb = fras.embed_image_bytes(raw)
        if emb is not None:
            embeddings.append(emb)
        person_dir = os.path.join(FACES_DIR, name)
        os.makedirs(person_dir, exist_ok=True)
        with open(os.path.join(person_dir, photo.filename), "wb") as f:
            f.write(raw)
    if not embeddings:
        raise HTTPException(400,
            "No face detected in any uploaded photo. "
            "Use a clear, front-facing photo with good lighting.")
    mean_emb  = np.mean(embeddings, axis=0)
    mean_emb /= (np.linalg.norm(mean_emb) + 1e-8)
    student = db.query(StudentDB).filter(StudentDB.roll_no == roll_no).first()
    if student:
        student.name       = name
        student.department = department
        student.embedding  = json.dumps(mean_emb.tolist())
    else:
        student = StudentDB(name=name, roll_no=roll_no,
                            department=department,
                            embedding=json.dumps(mean_emb.tolist()))
        db.add(student)
    db.commit(); db.refresh(student)
    fras.add_to_registry(name, mean_emb)
    return {"id": student.id, "name": student.name,
            "roll_no": student.roll_no,
            "message": (f"Enrolled from {len(embeddings)} photo(s). "
                        "Face added to live registry immediately.")}

@app.delete("/api/admin/students/{sid}")
def del_student(sid: int, db: Session = Depends(get_db)):
    s = db.query(StudentDB).filter(StudentDB.id == sid).first()
    if not s: raise HTTPException(404, "Student not found")
    fras.remove_from_registry(s.name)
    db.delete(s); db.commit()
    return {"ok": True}

# -- Faculty ------------------------------------------------------------------
@app.get("/api/admin/faculty")
def list_faculty(db: Session = Depends(get_db)):
    return [{"id": u.id, "name": u.name, "email": u.email}
            for u in db.query(UserDB).filter(UserDB.role == "faculty").all()]

@app.post("/api/admin/faculty")
def create_faculty(req: FacultyReq, db: Session = Depends(get_db)):
    if db.query(UserDB).filter(UserDB.email == req.email).first():
        raise HTTPException(400, "Email already registered")
    u = UserDB(name=req.name, email=req.email,
               hashed_pw=pwd_ctx.hash(req.password), role="faculty")
    db.add(u); db.commit(); db.refresh(u)
    return {"id": u.id, "name": u.name, "email": u.email}

# -- Faculty cameras ----------------------------------------------------------
@app.get("/api/faculty/cameras")
def faculty_cameras(db: Session = Depends(get_db)):
    return [{"id": c.id, "name": c.name, "location": c.location}
            for c in db.query(CameraDB).filter(CameraDB.is_active == True).all()]

# -- Sessions -----------------------------------------------------------------
@app.post("/api/sessions/start")
def start_session(req: SessionStartReq, db: Session = Depends(get_db)):
    camera = db.query(CameraDB).filter(CameraDB.id == req.camera_id).first()
    if not camera:
        raise HTTPException(404, "Camera not found")
    sync_registry(db)
    admin = db.query(UserDB).filter(UserDB.role == "admin").first()
    faculty_id = admin.id if admin else 1
    row = SessionDB(camera_id=req.camera_id, faculty_id=faculty_id,
                    subject=req.subject, section=req.section)
    db.add(row); db.commit(); db.refresh(row)
    session_id = row.id
    fras.start_stream(camera.rtsp_url)
    stop_event        = threading.Event()
    detections_store: List[dict] = []

    def detection_loop():
        seen: set = set()
        while not stop_event.is_set():
            try:
                frame = fras.get_latest_frame()
                if frame is None:
                    time.sleep(0.5)
                    continue
                results = fras.process_frame(frame)
                detections_store.clear()
                detections_store.extend([
                    {"bbox": r["bbox"], "is_live": r["is_live"],
                     "spoof_score": r["spoof_score"],
                     "name": r["name"], "similarity": r["similarity"]}
                    for r in results
                ])
                for r in results:
                    if not r["is_live"]:       continue
                    if r["name"] == "Unknown": continue
                    if r["name"] in seen:      continue
                    inner = SessionLocal()
                    try:
                        student = inner.query(StudentDB).filter(
                            StudentDB.name == r["name"]).first()
                        if student:
                            inner.add(AttendanceDB(
                                session_id=session_id,
                                student_id=student.id,
                                confidence=r["similarity"],
                                is_live=True,
                            ))
                            inner.commit()
                            seen.add(r["name"])
                            print(f"[OK ATTENDANCE] {r['name']} "
                                  f"{r['similarity']:.1%}  session={session_id}")
                    finally:
                        inner.close()
            except Exception as e:
                print(f"[detection_loop] error: {e}")
            time.sleep(2)

    t = threading.Thread(target=detection_loop, daemon=True)
    t.start()
    active_sessions[session_id] = {"stop": stop_event,
                                    "detections": detections_store,
                                    "thread": t}
    return {"session_id": session_id, "camera_name": camera.name,
            "camera_id": camera.id,
            "subject": req.subject, "section": req.section,
            "started_at": row.started_at.isoformat()}

@app.post("/api/sessions/{sid}/end")
def end_session(sid: int, db: Session = Depends(get_db)):
    row = db.query(SessionDB).filter(SessionDB.id == sid).first()
    if not row: raise HTTPException(404, "Session not found")
    if sid in active_sessions:
        active_sessions[sid]["stop"].set()
        del active_sessions[sid]
    fras.stop_stream()
    row.is_active = False
    row.ended_at  = datetime.utcnow()
    db.commit()
    return {"ok": True}

@app.get("/api/sessions/active")
def get_active(db: Session = Depends(get_db)):
    rows = db.query(SessionDB).filter(SessionDB.is_active == True).all()
    result = []
    for r in rows:
        cam = db.query(CameraDB).filter(CameraDB.id == r.camera_id).first()
        result.append({"id": r.id, "camera_id": r.camera_id,
                        "camera_name": cam.name if cam else "Unknown",
                        "subject": r.subject, "section": r.section,
                        "started_at": r.started_at.isoformat()})
    return result

@app.get("/api/sessions/{sid}/detections")
def get_detections(sid: int):
    ctx = active_sessions.get(sid)
    if not ctx:
        return {"detections": []}
    return {"detections": ctx["detections"]}

# -- MJPEG stream -------------------------------------------------------------
@app.get("/api/cameras/{cid}/stream")
def mjpeg_stream(cid: int):
    def generate():
        while True:
            jpeg = fras.get_jpeg_frame()
            if jpeg is None:
                time.sleep(0.1)
                continue
            yield (b"--frame\r\nContent-Type: image/jpeg\r\n\r\n"
                   + jpeg + b"\r\n")
            time.sleep(0.04)
    return StreamingResponse(generate(),
                             media_type="multipart/x-mixed-replace; boundary=frame")

# -- Attendance ---------------------------------------------------------------
@app.get("/api/attendance")
def get_attendance(session_id: Optional[int] = None,
                   db: Session = Depends(get_db)):
    q = db.query(AttendanceDB)
    if session_id:
        q = q.filter(AttendanceDB.session_id == session_id)
    rows = q.order_by(AttendanceDB.detected_at.desc()).limit(500).all()
    return [{"id":          r.id,
             "student":     r.student.name       if r.student else "Unknown",
             "roll_no":     r.student.roll_no    if r.student else "",
             "department":  r.student.department if r.student else "",
             "session_id":  r.session_id,
             "subject":     r.session.subject    if r.session else "",
             "detected_at": r.detected_at.isoformat(),
             "confidence":  round(r.confidence * 100, 1),
             "is_live":     r.is_live}
            for r in rows]

# -- Classes ------------------------------------------------------------------
@app.get("/api/admin/classes")
def list_classes(db: Session = Depends(get_db)):
    return [{"id": c.id, "name": c.name, "department": c.department,
             "subject": c.subject, "join_code": c.join_code,
             "created_at": c.created_at.isoformat()}
            for c in db.query(ClassDB).order_by(ClassDB.created_at.desc()).all()]

@app.post("/api/admin/classes")
def create_class(req: ClassReq, db: Session = Depends(get_db)):
    code = generate_join_code(db)
    c = ClassDB(name=req.name, department=req.department,
                subject=req.subject, join_code=code)
    db.add(c); db.commit(); db.refresh(c)
    return {"id": c.id, "name": c.name, "department": c.department,
            "subject": c.subject, "join_code": c.join_code,
            "created_at": c.created_at.isoformat()}

@app.delete("/api/admin/classes/{class_id}")
def delete_class(class_id: int, db: Session = Depends(get_db)):
    c = db.query(ClassDB).filter(ClassDB.id == class_id).first()
    if not c: raise HTTPException(404, "Class not found")
    db.delete(c); db.commit()
    return {"ok": True}

# -- Entry point --------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=False)
