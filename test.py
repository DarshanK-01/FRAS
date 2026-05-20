import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"

import cv2
import threading
import time
import numpy as np
import torch
import insightface
from insightface.app import FaceAnalysis
from facenet_pytorch import InceptionResnetV1  # ViT-style FaceNet embeddings
from PIL import Image
import torchvision.transforms as T

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------

FACES_DIR       = os.path.join(os.path.dirname(os.path.abspath(__file__)), "faces")
LIVENESS_THRESH = 0.5    # InsightFace antispoof: >= this → real face
RECOG_THRESH    = 0.65   # Cosine similarity: >= this → recognised
SUPPORTED_EXT   = {".jpg", ".jpeg", ".png", ".webp"}

# Long-distance config
# Upscale factor applied before detection — helps find small/distant faces.
# 2.0 = double resolution before detection. Higher = slower but finds smaller faces.
UPSCALE_FACTOR  = 2.0
# InsightFace det_size — larger = detects smaller faces, slower
DET_SIZE        = (640, 640)
# Minimum detection confidence — lower catches more distant faces
DET_THRESH      = 0.4

# ---------------------------------------------------------------------------
# FaceViT — using facenet-pytorch's pretrained VGGFace2 model
# (Inception-ResNet-V1 trained on VGGFace2, same embedding space as ViT FaceNet)
# ---------------------------------------------------------------------------

def get_device():
    if torch.cuda.is_available():
        return torch.device("cuda")
    elif torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def load_facevit(device):
    model = InceptionResnetV1(pretrained="vggface2").eval().to(device)
    return model


def upscale_for_detection(frame, factor):
    """Upscale frame using INTER_CUBIC for better small-face detection."""
    if factor == 1.0:
        return frame
    h, w = frame.shape[:2]
    return cv2.resize(frame, (int(w * factor), int(h * factor)),
                      interpolation=cv2.INTER_CUBIC)


# Preprocessing: align face crop → 160×160 → normalised tensor
_transform = T.Compose([
    T.Resize((160, 160)),
    T.ToTensor(),
    T.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])


def embed_face(model, device, bgr_crop):
    """Return L2-normalised 512-d embedding for a BGR face crop."""
    rgb = cv2.cvtColor(bgr_crop, cv2.COLOR_BGR2RGB)
    pil = Image.fromarray(rgb)
    tensor = _transform(pil).unsqueeze(0).to(device)
    with torch.no_grad():
        emb = model(tensor)
    emb = emb / emb.norm(dim=1, keepdim=True)  # L2 normalise
    return emb.squeeze(0).cpu().numpy()


def cosine_similarity(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


# ---------------------------------------------------------------------------
# Build face registry from images in FACES_DIR
# filename (without extension) = person's name
# ---------------------------------------------------------------------------

def build_registry(faces_dir, model, device, insightface_app):
    """
    Walk faces_dir/
        <person_name>/
            photo1.jpg
            photo2.jpg
            ...
    For each person, embed all photos and store the mean embedding.
    Mean embedding across angles = more robust recognition.
    Returns {name: mean_embedding}.
    """
    registry = {}

    if not os.path.isdir(faces_dir):
        print(f"[registry] Faces dir not found: {faces_dir}")
        return registry

    for person_name in sorted(os.listdir(faces_dir)):
        person_dir = os.path.join(faces_dir, person_name)
        if not os.path.isdir(person_dir):
            continue

        embeddings = []
        for fname in os.listdir(person_dir):
            _, ext = os.path.splitext(fname)
            if ext.lower() not in SUPPORTED_EXT:
                continue

            img_path = os.path.join(person_dir, fname)
            img = cv2.imread(img_path)
            if img is None:
                print(f"[registry]   Could not read {fname}, skipping.")
                continue

            faces = insightface_app.get(img)
            if not faces:
                print(f"[registry]   No face in {fname}, skipping.")
                continue

            # Best detection in this image
            face = max(faces, key=lambda f: f.det_score)
            x1, y1, x2, y2 = face.bbox.astype(int)
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(img.shape[1], x2), min(img.shape[0], y2)
            crop = img[y1:y2, x1:x2]
            if crop.size == 0:
                continue

            emb = embed_face(model, device, crop)
            embeddings.append(emb)
            print(f"[registry]   {person_name}/{fname} ✓")

        if not embeddings:
            print(f"[registry] No valid faces for '{person_name}', skipping.")
            continue

        # Average all angle embeddings → single robust descriptor
        mean_emb = np.mean(embeddings, axis=0)
        mean_emb = mean_emb / (np.linalg.norm(mean_emb) + 1e-8)  # re-normalise
        registry[person_name] = mean_emb
        print(f"[registry] '{person_name}' registered from {len(embeddings)} photo(s).")

    return registry


def identify(registry, embedding):
    """
    Compare embedding against registry.
    Returns (name, similarity) of best match, or ("Unknown", score).
    """
    best_name, best_sim = "Unknown", 0.0
    for name, ref_emb in registry.items():
        sim = cosine_similarity(embedding, ref_emb)
        if sim > best_sim:
            best_sim = sim
            best_name = name

    if best_sim < RECOG_THRESH:
        return "Unknown", best_sim
    return best_name, best_sim


# ---------------------------------------------------------------------------
# RTSP Stream
# ---------------------------------------------------------------------------

class RTSPStream:
    def __init__(self, rtsp_url):
        self.cap = cv2.VideoCapture(rtsp_url)
        self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        self.latest_frame = None
        self.stopped = False

    def start(self):
        threading.Thread(target=self._update, daemon=True).start()
        return self

    def _update(self):
        while not self.stopped:
            ret, frame = self.cap.read()
            if not ret:
                self.stopped = True
                continue
            self.latest_frame = frame

    def read(self):
        return self.latest_frame

    def stop(self):
        self.stopped = True
        self.cap.release()


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def run_detection(rtsp_url):
    device = get_device()
    print(f"Device: {device}")

    print("Loading InsightFace (detection + antispoof)...")
    insight_app = FaceAnalysis(
        name="buffalo_l",
        allowed_modules=["detection", "antispoof"],
        providers=["CPUExecutionProvider"],  # CoreML has shape bug with large det_size on Apple Silicon
    )
    # Larger det_size = detects smaller/more distant faces
    insight_app.prepare(ctx_id=0, det_size=DET_SIZE, det_thresh=DET_THRESH)

    print("Loading FaceViT (recognition)...")
    facevit = load_facevit(device)

    print("Building face registry...")
    registry = build_registry(FACES_DIR, facevit, device, insight_app)
    print(f"Registry ready: {list(registry.keys())}")

    stream = RTSPStream(rtsp_url).start()
    while stream.read() is None:
        time.sleep(0.1)

    print("Running. Press 'q' to quit.")

    while True:
        frame = stream.read()
        if frame is None:
            continue

        try:
            # Upscale before detection so distant small faces meet minimum pixel size
            detect_frame = upscale_for_detection(frame, UPSCALE_FACTOR)
            faces = insight_app.get(detect_frame)

            for face in faces:
                # Scale bbox back to original frame coordinates
                x1, y1, x2, y2 = (face.bbox / UPSCALE_FACTOR).astype(int)
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)

                # --- Liveness check ---
                spoof_score = getattr(face, "antispoof_score", None)
                if spoof_score is not None:
                    is_live = spoof_score >= LIVENESS_THRESH
                else:
                    is_live = True  # antispoof not available, skip check

                if not is_live:
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                    cv2.putText(frame, f"SPOOF {spoof_score:.2f}", (x1, y1 - 10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
                    continue

                # --- Recognition (only on live faces) ---
                crop = frame[y1:y2, x1:x2]
                if crop.size == 0:
                    continue

                emb = embed_face(facevit, device, crop)
                name, sim = identify(registry, emb)

                color = (0, 255, 0) if name != "Unknown" else (0, 165, 255)
                label = f"{name} ({sim:.2f})"
                if spoof_score is not None:
                    label += f" live:{spoof_score:.2f}"

                cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
                cv2.putText(frame, label, (x1, y1 - 10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)

        except Exception as e:
            print(f"[warn] {e}")

        cv2.imshow("FRAS — FaceViT + AntiSpoof", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    stream.stop()
    cv2.destroyAllWindows()


# ---------------------------------------------------------------------------
# FRASEngine — importable class for FastAPI
# ---------------------------------------------------------------------------

class FRASEngine:

    def __init__(self, faces_dir: str):
        self.faces_dir   = faces_dir
        self.device      = None
        self.insight_app = None
        self.facevit     = None
        self.registry    = {}          # { "Darshan": np.ndarray(512,) }
        self._lock       = threading.Lock()
        self._stream     = None        # RTSPStream instance or None

    def load(self):
        """Called ONCE at FastAPI startup. Loads models + scans faces/ dir."""
        self.device = get_device()
        self.insight_app = FaceAnalysis(
            name="buffalo_l",
            allowed_modules=["detection", "antispoof"],
            providers=["CPUExecutionProvider"],
        )
        self.insight_app.prepare(ctx_id=0, det_size=DET_SIZE, det_thresh=DET_THRESH)
        self.facevit  = load_facevit(self.device)
        self.registry = build_registry(
            self.faces_dir, self.facevit, self.device, self.insight_app
        )
        print(f"[FRASEngine] Ready. Registry: {list(self.registry.keys())}")

    def embed_image_bytes(self, raw: bytes):
        """Decode image bytes → detect face → return 512-d embedding or None."""
        arr = np.frombuffer(raw, np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is None:
            return None
        faces = self.insight_app.get(img)
        if not faces:
            return None
        face = max(faces, key=lambda f: f.det_score)
        x1, y1, x2, y2 = face.bbox.astype(int)
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(img.shape[1], x2), min(img.shape[0], y2)
        crop = img[y1:y2, x1:x2]
        if crop.size == 0:
            return None
        return embed_face(self.facevit, self.device, crop)

    def add_to_registry(self, name: str, emb):
        """Thread-safe upsert. Averages if name already exists."""
        with self._lock:
            if name in self.registry:
                combined = np.mean([self.registry[name], emb], axis=0)
                combined /= (np.linalg.norm(combined) + 1e-8)
                self.registry[name] = combined
            else:
                self.registry[name] = emb
        print(f"[FRASEngine] '{name}' added to registry.")

    def remove_from_registry(self, name: str):
        with self._lock:
            self.registry.pop(name, None)

    def process_frame(self, frame) -> list:
        """Full pipeline on one BGR frame.
        Returns list of dicts:
        { bbox:[x1,y1,x2,y2], is_live:bool, spoof_score:float|None,
          name:str, similarity:float }
        """
        detect_frame = upscale_for_detection(frame, UPSCALE_FACTOR)
        faces        = self.insight_app.get(detect_frame)
        with self._lock:
            reg = dict(self.registry)   # snapshot under lock
        results = []
        for face in faces:
            x1, y1, x2, y2 = (face.bbox / UPSCALE_FACTOR).astype(int)
            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(frame.shape[1], x2), min(frame.shape[0], y2)
            spoof_score = getattr(face, "antispoof_score", None)
            is_live = (spoof_score >= LIVENESS_THRESH) if spoof_score is not None else True
            if not is_live:
                results.append({"bbox": [x1, y1, x2, y2], "is_live": False,
                                 "spoof_score": spoof_score,
                                 "name": "SPOOF", "similarity": 0.0})
                continue
            crop = frame[y1:y2, x1:x2]
            if crop.size == 0:
                continue
            emb  = embed_face(self.facevit, self.device, crop)
            name, sim = identify(reg, emb)
            results.append({"bbox": [x1, y1, x2, y2], "is_live": True,
                             "spoof_score": spoof_score,
                             "name": name, "similarity": float(sim)})
        return results

    def start_stream(self, source):
        """Start RTSP stream. source = URL string or webcam int."""
        if self._stream:
            self._stream.stop()
        self._stream = RTSPStream(source).start()
        print(f"[FRASEngine] Stream started: {source}")

    def stop_stream(self):
        if self._stream:
            self._stream.stop()
            self._stream = None

    def get_latest_frame(self):
        if self._stream is None:
            return None
        return self._stream.read()

    def get_jpeg_frame(self):
        """Get latest frame, run detection, draw annotated boxes, return JPEG bytes.
        Colors: lime (53,241,200 BGR) = known, red = spoof, orange = unknown.
        Label format: "Darshan  87%"
        """
        frame = self.get_latest_frame()
        if frame is None:
            return None
        try:
            annotated = frame.copy()
            results   = self.process_frame(frame)
            for r in results:
                x1, y1, x2, y2 = r["bbox"]
                if not r["is_live"]:
                    color, label = (0, 0, 255), f"SPOOF {r['spoof_score']:.2f}"
                elif r["name"] != "Unknown":
                    color = (53, 241, 200)   # BGR lime
                    label = f"{r['name']}  {r['similarity']:.0%}"
                else:
                    color, label = (0, 165, 255), f"Unknown {r['similarity']:.2f}"
                cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
                cv2.putText(annotated, label, (x1, max(y1 - 8, 10)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            _, buf = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 80])
            return buf.tobytes()
        except Exception as e:
            print(f"[get_jpeg_frame] {e}")
            return None

    def test_rtsp(self, url: str, timeout: int = 5) -> bool:
        """Try to open an RTSP stream and grab one frame within timeout seconds.
        Returns True if successful, False otherwise.
        Used by the admin 'Test Connection' button.
        """
        cap      = cv2.VideoCapture(url)
        deadline = time.time() + timeout
        success  = False
        while time.time() < deadline:
            ret, _ = cap.read()
            if ret:
                success = True
                break
            time.sleep(0.2)
        cap.release()
        return success


# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="FRAS — FaceViT + AntiSpoof")
    parser.add_argument(
        "--source",
        default="rtsp",
        help="'cam' for laptop webcam, 'rtsp' for IP camera (default: rtsp)",
    )
    parser.add_argument(
        "--cam-index",
        type=int,
        default=0,
        help="Webcam device index (default: 0)",
    )
    args = parser.parse_args()

    RTSP_URL = "rtsp://2022.darshan.s.kakad%40ves.ac.in:Fras2026@10.48.33.136:554/stream"
    if args.source == "cam":
        run_detection(args.cam_index)   # int → OpenCV opens webcam
    else:
        run_detection(RTSP_URL)

