# FRAS — Face Recognition & Anti-Spoof System

A real-time face recognition system with liveness detection, built with InsightFace and FaceNet (Inception-ResNet-V1 on VGGFace2). Supports RTSP IP cameras, local webcams, and video files.

---

## Features

- **Face Detection** — InsightFace `buffalo_l` model with configurable detection size and threshold
- **Liveness / Anti-Spoof** — Rejects printed photos and screen replays using InsightFace's antispoof module
- **Face Recognition** — 512-d cosine-similarity matching via FaceNet (VGGFace2 pretrained)
- **Long-distance support** — upscaling before detection to catch small/distant faces
- **Multi-source input** — RTSP stream, webcam index, or video file
- **Multi-angle registry** — Averages embeddings across multiple reference photos per person for robust recognition
- **Adaptive UI labels** — Bounding box and label size scale with detected face size

---

## Project Structure

```
.
├── faces/                  # Reference face images (one folder per person)
│   ├── darshan/
│   │   ├── photo1.jpg
│   │   └── photo2.jpg
│   └── vineet/
│       └── ...
├── test.py                 # RTSP / webcam live stream detection
├── video.py                # Video file / webcam detection with pause support
├── requirements.txt
└── README.md
```

---

## Setup

### 1. Create and activate a virtual environment

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

> **Apple Silicon (M1/M2/M3):** The system automatically uses MPS acceleration when available. InsightFace detection runs on CPU to avoid a known CoreML shape bug with large `det_size` values.

---

## Adding Faces to the Registry

Create a sub-folder inside `faces/` named after the person, then drop in one or more clear face photos:

```
faces/
└── alice/
    ├── front.jpg
    ├── left_angle.jpg
    └── right_angle.jpg
```

Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`

More photos per person = more robust recognition across angles and lighting.

---

## Usage

### Live stream (RTSP IP camera)

Edit the `RTSP_URL` in `test.py`, then run:

```bash
python test.py --source rtsp
```

### Webcam

```bash
python test.py --source cam --cam-index 0
```

### Video file

Edit the `SOURCE` variable in `video.py` to point to your file, then run:

```bash
python video.py
```

**Controls (video file mode):**
- `Space` — pause / resume
- `Q` — quit

---

## Configuration

Both scripts share the same tunable constants at the top of the file:

| Parameter | Default | Description |
|---|---|---|
| `LIVENESS_THRESH` | `0.5` | Antispoof score threshold — faces below this are flagged as spoof |
| `RECOG_THRESH` | `0.65` | Cosine similarity threshold — below this is reported as Unknown |
| `UPSCALE_FACTOR` | `2.0` | Frame upscale before detection — higher catches smaller/distant faces, slower |
| `DET_SIZE` | `(640, 640)` | InsightFace detection input size |
| `DET_THRESH` | `0.4` | Minimum detection confidence |

---

## How It Works

1. Each frame is optionally upscaled (`UPSCALE_FACTOR`) before being passed to InsightFace for detection.
2. Detected bounding boxes are scaled back to original coordinates.
3. Each face is checked for liveness via the antispoof score. Spoofed faces are outlined in red and skipped.
4. Live faces are cropped, resized to 160×160, and embedded by the FaceNet model into a 512-d L2-normalised vector.
5. The embedding is compared against the registry using cosine similarity. The best match above `RECOG_THRESH` is displayed; otherwise the face is labelled "Unknown".

---

## Dependencies

| Package | Purpose |
|---|---|
| `insightface` | Face detection + antispoof |
| `facenet-pytorch` | Face recognition embeddings (Inception-ResNet-V1) |
| `torch` / `torchvision` | Model inference, image transforms |
| `opencv-python` | Video capture, frame processing, display |
| `onnxruntime` | InsightFace ONNX model backend |
| `Pillow` | Image conversion for FaceNet preprocessing |
| `numpy` | Embedding arithmetic |
