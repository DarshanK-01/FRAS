import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"

import cv2
import threading
import queue
import time
import numpy as np
import torch
from concurrent.futures import ThreadPoolExecutor
from insightface.app import FaceAnalysis
from facenet_pytorch import InceptionResnetV1
from PIL import Image
import torchvision.transforms as T

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------

FACES_DIR       = os.path.join(os.path.dirname(os.path.abspath(__file__)), "faces")
LIVENESS_THRESH = 0.5
RECOG_THRESH    = 0.62
SUPPORTED_EXT   = {".jpg", ".jpeg", ".png", ".webp"}

DET_SIZE        = (1280, 1280)
DET_THRESH      = 0.35
UPSCALE_FACTORS = [4.0, 3.0, 2.0, 1.0]
MIN_FACE_PX     = 30
CROP_SR_FACTOR  = 4
NMS_IOU_THRESH  = 0.4

# Pipeline queue sizes — small = low latency, large = smoother under load
RAW_QUEUE_SIZE    = 2   # frames waiting for detection
DETECT_QUEUE_SIZE = 2   # detected frames waiting for recognition
RESULT_QUEUE_SIZE = 4   # annotated frames waiting for display

# How many frames to skip between full detections (0 = every frame).
# On slow hardware raise this to 1 or 2 — the display still runs at full fps
# using the last known bounding boxes.
DETECT_EVERY_N = 0

# ---------------------------------------------------------------------------
# SOURCE CONFIG
# ---------------------------------------------------------------------------
SOURCE = "/Users/darshan/Projects/test copy/distance.mp4"

# ---------------------------------------------------------------------------
# Device
# ---------------------------------------------------------------------------

def get_device():
    if torch.cuda.is_available():
        return torch.device("cuda")
    elif torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


# ---------------------------------------------------------------------------
# FaceNet
# ---------------------------------------------------------------------------

def load_facenet(device):
    return InceptionResnetV1(pretrained="vggface2").eval().to(device)


# ---------------------------------------------------------------------------
# Image helpers
# ---------------------------------------------------------------------------

def upscale_frame(frame, factor):
    if factor == 1.0:
        return frame
    h, w = frame.shape[:2]
    return cv2.resize(frame, (int(w * factor), int(h * factor)),
                      interpolation=cv2.INTER_CUBIC)


def enhance_crop(crop, sr_factor=CROP_SR_FACTOR):
    """Bicubic SR + unsharp-mask on small face crops."""
    if sr_factor <= 1 or crop.size == 0:
        return crop
    h, w = crop.shape[:2]
    large = cv2.resize(crop, (w * sr_factor, h * sr_factor),
                       interpolation=cv2.INTER_CUBIC)
    blur  = cv2.GaussianBlur(large, (0, 0), sigmaX=2)
    return cv2.addWeighted(large, 1.5, blur, -0.5, 0)


# ---------------------------------------------------------------------------
# NMS
# ---------------------------------------------------------------------------

def iou(a, b):
    xA, yA = max(a[0], b[0]), max(a[1], b[1])
    xB, yB = min(a[2], b[2]), min(a[3], b[3])
    inter  = max(0, xB - xA) * max(0, yB - yA)
    if inter == 0:
        return 0.0
    areaA = (a[2] - a[0]) * (a[3] - a[1])
    areaB = (b[2] - b[0]) * (b[3] - b[1])
    return inter / (areaA + areaB - inter + 1e-8)


def nms(detections, iou_thresh=NMS_IOU_THRESH):
    if not detections:
        return []
    detections = sorted(detections, key=lambda d: d["score"], reverse=True)
    kept, suppressed = [], [False] * len(detections)
    for i, det in enumerate(detections):
        if suppressed[i]:
            continue
        kept.append(det)
        for j in range(i + 1, len(detections)):
            if not suppressed[j] and iou(det["bbox"], detections[j]["bbox"]) > iou_thresh:
                suppressed[j] = True
    return kept


# ---------------------------------------------------------------------------
# Multi-scale detection  (runs each scale in a thread pool)
# ---------------------------------------------------------------------------

def _detect_at_scale(args):
    """Worker: run InsightFace at one scale, return raw detections."""
    insight_app, frame, factor, orig_h, orig_w = args
    scaled = upscale_frame(frame, factor)
    try:
        faces = insight_app.get(scaled)
    except Exception:
        return []
    dets = []
    for face in faces:
        orig_bbox = (face.bbox / factor).astype(int)
        x1, y1, x2, y2 = orig_bbox
        x1, y1 = max(0, x1), max(0, y1)
        x2, y2 = min(orig_w, x2), min(orig_h, y2)
        if (x2 - x1) < MIN_FACE_PX or (y2 - y1) < MIN_FACE_PX:
            continue
        dets.append({
            "bbox":       [x1, y1, x2, y2],
            "score":      float(face.det_score),
            "face_obj":   face,
            "scale_used": factor,
        })
    return dets


def detect_multiscale(insight_app, frame, executor, scales=UPSCALE_FACTORS):
    """
    Run detection at every scale in parallel using a ThreadPoolExecutor,
    then merge with NMS.
    """
    h, w = frame.shape[:2]
    # Deduplicate scales that resolve to the same pixel dimensions
    seen, unique_scales = set(), []
    for f in scales:
        key = (int(w * f), int(h * f))
        if key not in seen:
            seen.add(key)
            unique_scales.append(f)

    args_list = [(insight_app, frame, f, h, w) for f in unique_scales]
    all_dets  = []
    for result in executor.map(_detect_at_scale, args_list):
        all_dets.extend(result)

    return nms(all_dets)


# ---------------------------------------------------------------------------
# FaceNet embedding
# ---------------------------------------------------------------------------

_transform = T.Compose([
    T.Resize((160, 160)),
    T.ToTensor(),
    T.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])


def embed_face(model, device, bgr_crop):
    enhanced = enhance_crop(bgr_crop)
    rgb      = cv2.cvtColor(enhanced, cv2.COLOR_BGR2RGB)
    tensor   = _transform(Image.fromarray(rgb)).unsqueeze(0).to(device)
    with torch.no_grad():
        emb = model(tensor)
    emb = emb / emb.norm(dim=1, keepdim=True)
    return emb.squeeze(0).cpu().numpy()


def cosine_similarity(a, b):
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-8))


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------

def build_registry(faces_dir, model, device, insightface_app):
    registry = {}
    if not os.path.isdir(faces_dir):
        print(f"[registry] Faces dir not found: {faces_dir}")
        return registry

    # Use a small pool just for registry building (no display thread yet)
    with ThreadPoolExecutor(max_workers=len(UPSCALE_FACTORS)) as pool:
        for person_name in sorted(os.listdir(faces_dir)):
            person_dir = os.path.join(faces_dir, person_name)
            if not os.path.isdir(person_dir):
                continue

            embeddings = []
            for fname in os.listdir(person_dir):
                _, ext = os.path.splitext(fname)
                if ext.lower() not in SUPPORTED_EXT:
                    continue
                img = cv2.imread(os.path.join(person_dir, fname))
                if img is None:
                    print(f"[registry]   Cannot read {fname}, skipping.")
                    continue

                dets = detect_multiscale(insightface_app, img, pool)
                if not dets:
                    print(f"[registry]   No face in {fname}, skipping.")
                    continue

                best = max(dets, key=lambda d: d["score"])
                x1, y1, x2, y2 = best["bbox"]
                crop = img[y1:y2, x1:x2]
                if crop.size == 0:
                    continue

                emb = embed_face(model, device, crop)
                embeddings.append(emb)
                print(f"[registry]   {person_name}/{fname} ✓  "
                      f"(scale {best['scale_used']}x, score {best['score']:.2f})")

            if not embeddings:
                print(f"[registry] No valid faces for '{person_name}', skipping.")
                continue

            mean_emb              = np.mean(embeddings, axis=0)
            mean_emb              = mean_emb / (np.linalg.norm(mean_emb) + 1e-8)
            registry[person_name] = mean_emb
            print(f"[registry] '{person_name}' → {len(embeddings)} photo(s).")

    return registry


def identify(registry, embedding):
    best_name, best_sim = "Unknown", 0.0
    for name, ref_emb in registry.items():
        sim = cosine_similarity(embedding, ref_emb)
        if sim > best_sim:
            best_sim, best_name = sim, name
    if best_sim < RECOG_THRESH:
        return "Unknown", best_sim
    return best_name, best_sim


# ---------------------------------------------------------------------------
# Drawing
# ---------------------------------------------------------------------------

def draw_label(frame, text, x1, y1, x2, y2, color):
    box_h      = y2 - y1
    font_scale = max(0.35, min(1.2, box_h / 200.0))
    thickness  = max(1, int(font_scale * 2))
    (tw, th), baseline = cv2.getTextSize(
        text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, thickness)
    ty = (y1 - baseline - 4) if (y1 - th - baseline - 4 >= 0) else (y1 + th + 4)
    tx = min(x1, frame.shape[1] - tw - 4)
    cv2.putText(frame, text, (tx, ty),
                cv2.FONT_HERSHEY_SIMPLEX, font_scale, color, thickness, cv2.LINE_AA)


def annotate_frame(frame, detections):
    """Draw all bounding boxes + labels onto a copy of frame."""
    out = frame.copy()
    for det in detections:
        x1, y1, x2, y2 = det["bbox"]
        box_h     = y2 - y1
        box_thick = max(1, int(box_h / 100))
        color     = det["color"]
        cv2.rectangle(out, (x1, y1), (x2, y2), color, box_thick)
        draw_label(out, det["label"], x1, y1, x2, y2, color)
    return out


# ---------------------------------------------------------------------------
# Pipeline threads
# ---------------------------------------------------------------------------

class FrameReaderThread(threading.Thread):
    """
    Thread 1 — reads frames from the source as fast as possible and puts
    them into raw_queue.  For video files it also tracks pause state.
    """

    def __init__(self, source, raw_queue: queue.Queue):
        super().__init__(daemon=True)
        self.source    = source
        self.is_file   = isinstance(source, str)
        self.raw_queue = raw_queue
        self.paused    = False
        self.stopped   = False
        self.cap       = cv2.VideoCapture(source)
        if not self.cap.isOpened():
            raise RuntimeError(f"Cannot open source: {source}")
        self.fps   = self.cap.get(cv2.CAP_PROP_FPS) or 30
        self.total = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT)) if self.is_file else 0

    def run(self):
        frame_delay = 1.0 / self.fps if self.is_file else 0.0
        while not self.stopped:
            if self.paused:
                time.sleep(0.03)
                continue
            ret, frame = self.cap.read()
            if not ret:
                # Signal end-of-stream
                self.raw_queue.put(None)
                break
            pos  = int(self.cap.get(cv2.CAP_PROP_POS_FRAMES))
            info = (f"Frame {pos}/{self.total}  |  SPACE pause/resume  |  Q quit"
                    if self.is_file else "")
            # Block if the downstream queue is full (back-pressure)
            self.raw_queue.put((frame, info), block=True)
            if frame_delay:
                time.sleep(frame_delay)

    def toggle_pause(self):
        self.paused = not self.paused

    def stop(self):
        self.stopped = True
        self.cap.release()


class DetectorThread(threading.Thread):
    """
    Thread 2 — pulls raw frames, runs multi-scale InsightFace detection
    (each scale in its own sub-thread via executor), pushes results.
    """

    def __init__(self, insight_app, raw_queue: queue.Queue,
                 detect_queue: queue.Queue):
        super().__init__(daemon=True)
        self.insight_app  = insight_app
        self.raw_queue    = raw_queue
        self.detect_queue = detect_queue
        self.stopped      = False
        # One worker per scale so all scales run truly in parallel
        self.executor     = ThreadPoolExecutor(max_workers=len(UPSCALE_FACTORS),
                                               thread_name_prefix="scale")
        self._frame_count = 0
        self._last_dets   = []   # reuse last detections on skipped frames

    def run(self):
        while not self.stopped:
            try:
                item = self.raw_queue.get(timeout=1.0)
            except queue.Empty:
                continue

            if item is None:                    # end-of-stream sentinel
                self.detect_queue.put(None)
                break

            frame, info = item
            self._frame_count += 1

            if DETECT_EVERY_N > 0 and (self._frame_count % (DETECT_EVERY_N + 1)) != 0:
                # Skip detection — reuse last known boxes
                dets = self._last_dets
            else:
                dets = detect_multiscale(self.insight_app, frame,
                                         self.executor)
                self._last_dets = dets

            self.detect_queue.put((frame, dets, info), block=True)

    def stop(self):
        self.stopped = True
        self.executor.shutdown(wait=False)


class RecognizerThread(threading.Thread):
    """
    Thread 3 — pulls detected frames, runs FaceNet embedding + identity
    lookup for every face (faces within a frame are processed in parallel),
    pushes annotated result dicts.
    """

    def __init__(self, facenet, device, registry,
                 detect_queue: queue.Queue, result_queue: queue.Queue):
        super().__init__(daemon=True)
        self.facenet      = facenet
        self.device       = device
        self.registry     = registry
        self.detect_queue = detect_queue
        self.result_queue = result_queue
        self.stopped      = False
        # One worker per face (typically 1-4 faces in frame)
        self.executor     = ThreadPoolExecutor(max_workers=4,
                                               thread_name_prefix="recog")

    def _process_face(self, args):
        """Embed one face crop and return annotation dict."""
        frame, det = args
        x1, y1, x2, y2 = det["bbox"]
        face            = det["face_obj"]

        spoof_score = getattr(face, "antispoof_score", None)
        is_live     = (spoof_score >= LIVENESS_THRESH) if spoof_score is not None else True

        if not is_live:
            return {
                "bbox":  [x1, y1, x2, y2],
                "label": f"SPOOF {spoof_score:.2f}",
                "color": (0, 0, 255),
            }

        crop = frame[y1:y2, x1:x2]
        if crop.size == 0:
            return None

        emb       = embed_face(self.facenet, self.device, crop)
        name, sim = identify(self.registry, emb)
        color     = (0, 255, 0) if name != "Unknown" else (0, 165, 255)
        label     = f"{name} ({sim:.2f})"
        if spoof_score is not None:
            label += f" live:{spoof_score:.2f}"

        return {"bbox": [x1, y1, x2, y2], "label": label, "color": color}

    def run(self):
        while not self.stopped:
            try:
                item = self.detect_queue.get(timeout=1.0)
            except queue.Empty:
                continue

            if item is None:                    # end-of-stream sentinel
                self.result_queue.put(None)
                break

            frame, dets, info = item

            # Process all faces in this frame concurrently
            annotations = []
            if dets:
                futures = [self.executor.submit(self._process_face, (frame, d))
                           for d in dets]
                for fut in futures:
                    try:
                        ann = fut.result()
                        if ann:
                            annotations.append(ann)
                    except Exception as e:
                        print(f"[recog warn] {e}")

            self.result_queue.put((frame, annotations, info), block=True)

    def stop(self):
        self.stopped = True
        self.executor.shutdown(wait=False)


# ---------------------------------------------------------------------------
# Main — display loop (main thread, required by OpenCV/macOS)
# ---------------------------------------------------------------------------

def run_detection(source):
    device = get_device()
    print(f"Device: {device}")

    print("Loading InsightFace (detection + antispoof)...")
    insight_app = FaceAnalysis(
        name="buffalo_l",
        allowed_modules=["detection", "antispoof"],
        providers=["CPUExecutionProvider"],
    )
    insight_app.prepare(ctx_id=0, det_size=DET_SIZE, det_thresh=DET_THRESH)

    print("Loading FaceNet (VGGFace2)...")
    facenet = load_facenet(device)

    print("Building face registry...")
    registry = build_registry(FACES_DIR, facenet, device, insight_app)
    print(f"Registry ready: {list(registry.keys())}")

    # ---- Queues ----
    raw_queue    = queue.Queue(maxsize=RAW_QUEUE_SIZE)
    detect_queue = queue.Queue(maxsize=DETECT_QUEUE_SIZE)
    result_queue = queue.Queue(maxsize=RESULT_QUEUE_SIZE)

    # ---- Threads ----
    reader    = FrameReaderThread(source, raw_queue)
    detector  = DetectorThread(insight_app, raw_queue, detect_queue)
    recognizer = RecognizerThread(facenet, device, registry,
                                  detect_queue, result_queue)

    print(f"Opening source: {source}")
    reader.start()
    detector.start()
    recognizer.start()

    # Wait for first frame so the window opens cleanly
    print("Running.  Q = quit  |  SPACE = pause/resume (video files)")

    fps_counter, fps_t0, display_fps = 0, time.time(), 0.0

    while True:
        try:
            item = result_queue.get(timeout=1.0)
        except queue.Empty:
            # Check if all threads have finished
            if not reader.is_alive() and result_queue.empty():
                break
            key = cv2.waitKey(1) & 0xFF
            if key == ord('q'):
                break
            continue

        if item is None:
            print("Stream ended.")
            break

        frame, annotations, info = item

        # Annotate
        display = annotate_frame(frame, annotations)

        # FPS overlay
        fps_counter += 1
        elapsed = time.time() - fps_t0
        if elapsed >= 1.0:
            display_fps = fps_counter / elapsed
            fps_counter, fps_t0 = 0, time.time()

        cv2.putText(display, f"FPS: {display_fps:.1f}",
                    (10, 28), cv2.FONT_HERSHEY_SIMPLEX, 0.8,
                    (0, 255, 255), 2, cv2.LINE_AA)

        if info:
            cv2.putText(display, info,
                        (10, display.shape[0] - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.5,
                        (200, 200, 200), 1, cv2.LINE_AA)

        cv2.imshow("FRAS — FaceNet + AntiSpoof", display)
        key = cv2.waitKey(1) & 0xFF   # non-blocking — display runs at full speed
        if key == ord('q'):
            break
        if key == ord(' '):
            reader.toggle_pause()

    # ---- Cleanup ----
    reader.stop()
    detector.stop()
    recognizer.stop()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    run_detection(SOURCE)
