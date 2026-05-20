"""
fras_engine.py
--------------
Wraps the existing FRAS detection pipeline (test.py logic) and exposes it
as a session-scoped service callable from FastAPI.

Each active AttendanceSession gets its own FRASWorker that:
  1. Connects to the camera RTSP stream for the classroom.
  2. Detects and recognises faces from the org's enrolled students.
  3. Writes AttendanceRecord rows as students are identified.
  4. Can be stopped by faculty / on session end.
"""

import os
import cv2
import threading
import time
import numpy as np
import torch
from datetime import datetime
from typing import Dict, Optional
import logging

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lazy imports of heavy models — only loaded when a session actually starts
# ---------------------------------------------------------------------------

_insight_app = None
_insight_lock = threading.Lock()


def _get_insight_app():
    global _insight_app
    with _insight_lock:
        if _insight_app is None:
            from insightface.app import FaceAnalysis
            app = FaceAnalysis(
                name="buffalo_l",
                allowed_modules=["detection", "antispoof"],
                providers=["CPUExecutionProvider"],
            )
            app.prepare(ctx_id=0, det_size=(640, 640), det_thresh=0.4)
            _insight_app = app
    return _insight_app


_facenet_model = None
_facenet_lock = threading.Lock()


def _get_facenet(device):
    global _facenet_model
    with _facenet_lock:
        if _facenet_model is None:
            from facenet_pytorch import InceptionResnetV1
            _facenet_model = InceptionResnetV1(pretrained="vggface2").eval().to(device)
    return _facenet_model


# ---------------------------------------------------------------------------
# Embedding helpers (same as test.py)
# ---------------------------------------------------------------------------

import torchvision.transforms as T
from PIL import Image

_transform = T.Compose([
    T.Resize((160, 160)),
    T.ToTensor(),
    T.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])


def _get_device():
    if torch.cuda.is_available():
        return torch.device("cuda")
    elif torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def _embed_face(model, device, bgr_crop):
    rgb = cv2.cvtColor(bgr_crop, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(rgb)
    tensor = _transform(pil).unsqueeze(0).to(device)
    with torch.no_grad():
        emb = model(tensor)
    emb = emb / emb.norm(dim=1, keepdim=True)
    return emb.squeeze(0).cpu().numpy()


def _cosine_similarity(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


# ---------------------------------------------------------------------------
# Registry builder
# ---------------------------------------------------------------------------

def build_registry_for_session(students, faces_base_dir: str) -> Dict[int, np.ndarray]:
    """
    Build {student_id: mean_embedding} for all enrolled students in the org.
    Uses pre-stored .npy embedding files if available, else computes from face images.
    """
    device = _get_device()
    insight_app = _get_insight_app()
    facenet = _get_facenet(device)

    registry: Dict[int, np.ndarray] = {}
    SUPPORTED_EXT = {".jpg", ".jpeg", ".png", ".webp"}

    for student in students:
        if not student.is_enrolled:
            continue

        # Fast path: pre-computed embedding
        if student.embedding_path and os.path.isfile(student.embedding_path):
            emb = np.load(student.embedding_path)
            registry[student.id] = emb
            continue

        # Slow path: compute from face images
        face_dir = student.face_dir or os.path.join(faces_base_dir, str(student.id))
        if not os.path.isdir(face_dir):
            logger.warning(f"[fras_engine] No face dir for student {student.id}")
            continue

        embeddings = []
        for fname in os.listdir(face_dir):
            _, ext = os.path.splitext(fname)
            if ext.lower() not in SUPPORTED_EXT:
                continue
            img = cv2.imread(os.path.join(face_dir, fname))
            if img is None:
                continue
            faces = insight_app.get(img)
            if not faces:
                continue
            face = max(faces, key=lambda f: f.det_score)
            x1, y1, x2, y2 = face.bbox.astype(int)
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(img.shape[1], x2), min(img.shape[0], y2)
            crop = img[y1:y2, x1:x2]
            if crop.size == 0:
                continue
            embeddings.append(_embed_face(facenet, device, crop))

        if embeddings:
            mean_emb = np.mean(embeddings, axis=0)
            mean_emb = mean_emb / (np.linalg.norm(mean_emb) + 1e-8)
            registry[student.id] = mean_emb

            # Cache for future sessions
            if student.embedding_path:
                np.save(student.embedding_path, mean_emb)

    logger.info(f"[fras_engine] Registry built: {len(registry)} student(s).")
    return registry


# ---------------------------------------------------------------------------
# FRAS Worker
# ---------------------------------------------------------------------------

LIVENESS_THRESH = 0.5
RECOG_THRESH    = 0.65
UPSCALE_FACTOR  = 2.0


class FRASWorker:
    """Runs face detection + recognition in a background thread for one session."""

    def __init__(
        self,
        session_id: int,
        rtsp_urls: list,            # list of camera RTSP URLs for the classroom
        registry: Dict[int, np.ndarray],   # {student_id: embedding}
        on_recognised,              # callback(student_id, confidence, detected_at)
    ):
        self.session_id     = session_id
        self.rtsp_urls      = rtsp_urls
        self.registry       = registry
        self.on_recognised  = on_recognised

        self._stop_event    = threading.Event()
        self._thread        = None

        # Stats (thread-safe reads OK for display)
        self.detected_faces    = 0
        self.recognised_faces  = 0
        self.last_updated: Optional[datetime] = None
        self.recognised_ids    = set()   # avoid duplicate records per session

    def start(self):
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()
        logger.info(f"[FRASWorker] Session {self.session_id} started.")

    def stop(self):
        self._stop_event.set()
        if self._thread:
            self._thread.join(timeout=10)
        logger.info(f"[FRASWorker] Session {self.session_id} stopped.")

    @property
    def is_running(self):
        return self._thread is not None and self._thread.is_alive()

    def _run(self):
        device = _get_device()
        insight_app = _get_insight_app()
        facenet = _get_facenet(device)

        caps = []
        for url in self.rtsp_urls:
            cap = cv2.VideoCapture(url)
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            caps.append(cap)

        if not caps:
            logger.error(f"[FRASWorker] No cameras for session {self.session_id}")
            return

        try:
            while not self._stop_event.is_set():
                for cap in caps:
                    ret, frame = cap.read()
                    if not ret:
                        continue

                    try:
                        h, w = frame.shape[:2]
                        detect_frame = cv2.resize(
                            frame,
                            (int(w * UPSCALE_FACTOR), int(h * UPSCALE_FACTOR)),
                            interpolation=cv2.INTER_CUBIC
                        )
                        faces = insight_app.get(detect_frame)
                        self.detected_faces += len(faces)

                        for face in faces:
                            x1, y1, x2, y2 = (face.bbox / UPSCALE_FACTOR).astype(int)
                            x1, y1 = max(0, x1), max(0, y1)
                            x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)

                            # Liveness
                            spoof_score = getattr(face, "antispoof_score", None)
                            if spoof_score is not None and spoof_score < LIVENESS_THRESH:
                                continue

                            # Recognition
                            crop = frame[y1:y2, x1:x2]
                            if crop.size == 0:
                                continue

                            emb = _embed_face(facenet, device, crop)
                            best_id, best_sim = None, 0.0
                            for sid, ref_emb in self.registry.items():
                                sim = _cosine_similarity(emb, ref_emb)
                                if sim > best_sim:
                                    best_sim = sim
                                    best_id = sid

                            if best_id and best_sim >= RECOG_THRESH and best_id not in self.recognised_ids:
                                self.recognised_ids.add(best_id)
                                self.recognised_faces += 1
                                self.last_updated = datetime.utcnow()
                                self.on_recognised(best_id, best_sim, self.last_updated)

                    except Exception as e:
                        logger.warning(f"[FRASWorker] Frame error: {e}")

                time.sleep(0.03)  # ~30 fps max per camera cycle

        finally:
            for cap in caps:
                cap.release()


# ---------------------------------------------------------------------------
# Global session manager
# ---------------------------------------------------------------------------

_active_workers: Dict[int, FRASWorker] = {}
_workers_lock = threading.Lock()


def start_session_worker(session_id, rtsp_urls, registry, on_recognised):
    worker = FRASWorker(session_id, rtsp_urls, registry, on_recognised)
    with _workers_lock:
        _active_workers[session_id] = worker
    worker.start()
    return worker


def stop_session_worker(session_id):
    with _workers_lock:
        worker = _active_workers.pop(session_id, None)
    if worker:
        worker.stop()


def get_worker_status(session_id) -> Optional[dict]:
    with _workers_lock:
        worker = _active_workers.get(session_id)
    if not worker:
        return None
    return {
        "session_id":       session_id,
        "is_running":       worker.is_running,
        "detected_faces":   worker.detected_faces,
        "recognised_faces": worker.recognised_faces,
        "last_updated":     worker.last_updated,
    }
