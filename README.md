<p align="center">
  <img src="./assets/banner.svg" alt="Assistive AI Platform — Real-time computer vision and spatial audio guidance" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12-0E3A8A?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.104+-0B6B3A?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js-14-111316?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/ONNX_Runtime-YOLOv8n-0E3A8A?style=flat-square" alt="ONNX Runtime YOLOv8n" />
  <img src="https://img.shields.io/badge/Accessibility-WCAG_2.2_AA-FFD000?style=flat-square&labelColor=111316" alt="WCAG 2.2 AA" />
  <img src="https://img.shields.io/badge/Tests-133_Passing-0B6B3A?style=flat-square" alt="133 Unit Tests Passing" />
  <img src="https://img.shields.io/badge/License-MIT-37404C?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <strong>Turn a camera feed or photo into prioritized spoken guidance — offline-first, no cloud account, no video leaving your device.</strong>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#api--websocket-reference">API Reference</a> ·
  <a href="#accessibility--keyboard-shortcuts">Accessibility</a> ·
  <a href="#testing--verification">Testing</a>
</p>

---

## Overview

**Assistive AI Platform** is a real-time multimodal computer vision system designed to help blind and low-vision users navigate unfamiliar environments with clear, calm, and prioritized audio feedback.

Point your camera forward (or upload any photo) and the platform combines **YOLOv8n object detection**, **EasyOCR text recognition**, **BLIP / LLaVA scene description**, and **Web Speech API text-to-speech** into one accessible web interface built around the **Daylight Wayfinding Signal** design system.

### Key Capabilities

| Capability | Technology | What It Does |
| :--- | :--- | :--- |
| **Object Detection** | YOLOv8n (ONNX Runtime) | Detects 80+ everyday COCO object classes with bounding-box overlays and confidence bars. |
| **Spatial Field Guidance** | Monocular geometry heuristic | Maps detections to `LEFT` / `AHEAD` / `RIGHT` directional zones with approximate distance in meters. |
| **Scene Description** | BLIP / LLaVA + fallback chain | Generates natural-language scene summaries; degrades gracefully (`VLM → Detection Summary → Static`). |
| **Text Recognition (OCR)** | EasyOCR + post-correction | Reads signs, doors, labels, and printed text with digit/letter cleanup, polygon overlay, and one-tap copy. |
| **Hazard Priority Alerts** | Proximity & approach-rate rules | Debounced assertive voice warnings and visual rings when people or vehicles enter `<1.5 m` range. |
| **Dual TTS Output** | Web Speech API & `pyttsx3` | Instant zero-latency browser speech with adjustable rate, volume, mute, and emergency interrupt. |
| **Photo Upload Fallback** | Built-in client pipeline | Lets anyone test detection, OCR, and scene description on desktops without a webcam. |
| **Offline-First Design** | Local inference + in-memory fallback | Core detection, OCR, TTS, and alerts run locally. Redis is optional in development. |

---

## Interface & Accessibility

Designed for **both** outdoor/daylight mobile use and brightly lit desktop projector evaluations:

- **Daylight Wayfinding Signal** default theme (`#F3F4F0` enamel ground, `#0E3A8A` transit-cobalt structural bars, `#FFD000` tactile signal highlights).
- **True High-Contrast Mode (`H`)**: flips to pure `#000000` / `#FFFFFF` / `#FFE500` AAA plates with 2px borders (persisted in `localStorage`).
- **Self-hosted offline typography**: **Archivo** (display), **Atkinson Hyperlegible** (Braille Institute low-vision body face so `I`, `l`, `1`, `O`, `0` stay unmistakable), and **JetBrains Mono** (measurements, keycaps, API JSON).
- **Interactive Guidance Board** on `/` with clickable `Crosswalk`, `Corridor`, and `Door Sign` sample scenes powered by live browser speech synthesis.
- **Full screen-reader support**: semantic landmarks (single `<main>`), skip links, assertive ARIA live regions for proximity alerts, polite live regions for scene descriptions/telemetry, and `prefers-reduced-motion` support.

### Keyboard Shortcuts (`/app`)

| Key | Action |
| :--- | :--- |
| `D` | Force-generate and describe current scene (`force_describe: true`) |
| `O` | Announce detected objects sorted by nearest distance |
| `R` | Read all recognized OCR text aloud |
| `Space` | Pause / resume live camera frame streaming |
| `M` | Mute / unmute speech output |
| `H` | Toggle WCAG AAA high-contrast mode |
| `?` | Open keyboard shortcuts modal |
| `Esc` | Stop speaking immediately or close modal |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend (Next.js 14 + TypeScript)"]
        CAM["Webcam / Photo Upload\n(<=960px JPEG)"]
        UI["Wayfinding UI\nCanvas Overlay + Spatial Field"]
        TTS_C["Web Speech API\nPriority Audio"]
    end

    subgraph Server ["Backend (FastAPI + Uvicorn)"]
        WS["WebSocket /ws/{client_id}\nBackpressure Queue + Lock"]
        POOL["ThreadPoolExecutor\n(Parallel Non-Blocking)"]
        YOLO["YOLOv8n ONNX\nObject Detection"]
        OCR["EasyOCR\nText + Post-Correction"]
        VLM["BLIP / LLaVA\nThrottled Fallback Chain"]
        ALERT["Hazard Engine\nProximity + Approach"]
    end

    CAM -- "base64 JPEG" --> WS
    WS --> POOL
    POOL --> YOLO
    POOL --> OCR
    POOL -. "throttled / force_describe" .-> VLM
    YOLO --> ALERT
    YOLO --> WS
    OCR --> WS
    VLM --> WS
    ALERT --> WS
    WS -- "JSON + FPS + latency_ms" --> UI
    UI --> TTS_C
```

- **Non-blocking inference**: YOLOv8n and EasyOCR run in parallel inside `INFERENCE_EXECUTOR` via `asyncio.gather`, keeping the FastAPI event loop responsive.
- **Smart VLM throttling**: Heavy BLIP/LLaVA captioning runs on the first frame, every ~2 seconds, or immediately when the user triggers **Describe Now** (`D`).
- **Telemetry**: Every WebSocket payload includes real `latency_ms`, rolling `fps`, `frame_width`, and `frame_height` for pixel-aligned canvas bounding boxes.

---

## Quick Start

### Prerequisites

- **Python** 3.10+ (tested on Python 3.12)
- **Node.js** 18+ and npm
- *(Optional)* **Redis** for shared token blacklisting & caching (automatically falls back to in-memory storage in development)

### Option 1: Local Development

**1. Clone the repository**

```bash
git clone https://github.com/shaswatmishra346-web/assistive-ai-platform.git
cd assistive-ai-platform
```

**2. Start the Backend (FastAPI)**

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and set SECRET_KEY (generate with: openssl rand -hex 32)

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**3. Start the Frontend (Next.js 14)**

```bash
cd frontend
npm install
echo NEXT_PUBLIC_BACKEND_URL=http://localhost:8000 > .env.local
npm run dev
```

Open **`http://localhost:3000`** (or jump directly to **`http://localhost:3000/app`**).

> **Note:** On the first run, the backend automatically initializes `yolov8n.onnx` and loads the BLIP captioning model (~500 MB) if internet access is available. For fully offline VLM usage, set `VLM_LOCAL_MODEL_PATH` in `backend/.env`.

### Option 2: Docker Compose

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and set a strong SECRET_KEY

docker-compose up --build -d

# Verify backend health
curl http://localhost:8000/health
```

- Frontend: `http://localhost:3000`
- Backend API & Swagger UI: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`
- Prometheus metrics: `http://localhost:8000/metrics`

---

## API & WebSocket Reference

### REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Full service health report (YOLO, OCR, VLM, TTS, Redis). |
| `GET` | `/metrics` | Prometheus metrics endpoint for latency, FPS, and fallback telemetry. |
| `POST` | `/api/detect` | Object detection on a base64 JPEG frame with distance & direction. |
| `POST` | `/api/ocr` | EasyOCR text recognition with post-correction & bounding polygons. |
| `POST` | `/api/describe` | Scene description using BLIP/LLaVA with template/static fallback. |
| `POST` | `/api/speak` | Server-side `pyttsx3` speech synthesis queue. |
| `WS` | `/ws/{client_id}` | Real-time streaming inference pipeline. |

### WebSocket Message Format (`WS /ws/{client_id}`)

**Client → Server**

```json
{
  "frame": "<base64_jpeg>",
  "timestamp": 1734880000.12,
  "client_id": "client_abc123",
  "force_describe": false
}
```

**Server → Client**

```json
{
  "detections": [
    {
      "bbox": [120.0, 90.0, 310.0, 420.0],
      "label": "person",
      "confidence": 0.91,
      "distance": 2.1,
      "direction": "center"
    }
  ],
  "ocr_results": [
    {
      "text": "EXIT",
      "confidence": 0.94,
      "bbox": [[40, 30], [110, 30], [110, 62], [40, 62]]
    }
  ],
  "scene_description": "A person standing in a hallway near an exit sign.",
  "vlm_source": "blip",
  "vlm_fallback": false,
  "offline_mode": false,
  "emergency_alerts": [],
  "latency_ms": 48.2,
  "fps": 14.8,
  "frame_width": 640,
  "frame_height": 480
}
```

---

## Configuration

### Backend (`backend/.env`)

| Variable | Required | Default | Notes |
| :--- | :---: | :--- | :--- |
| `SECRET_KEY` | Yes | — | Minimum 32-char random secret (`openssl rand -hex 32`). |
| `ENVIRONMENT` | No | `development` | `development`, `staging`, or `production`. |
| `MODEL_BASE_PATH` | No | `/app/models` | Directory containing `yolov8n.onnx` (auto-falls back to `backend/app/models`). |
| `VLM_MODEL_NAME` | No | `Salesforce/blip-image-captioning-base` | HuggingFace model ID for captioning. |
| `VLM_LOCAL_MODEL_PATH` | No | `""` | Optional local model folder for air-gapped/offline use. |
| `REDIS_HOST` / `REDIS_PORT` | No | `localhost:6379` | Optional token blacklist & cache store. |
| `ALLOWED_ORIGINS` | No | localhost dev | Comma-separated origins for CORS & WebSocket in production. |
| `RATE_LIMIT_ENABLED` | No | `false` | Enables token-bucket HTTP rate limiting (`429`). |
| `MAX_FRAME_SIZE_BYTES` | No | `512000` | Maximum decoded frame size (500 KB). |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Notes |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_BACKEND_URL` | Yes | `http://localhost:8000` | Base HTTP/WS URL for the FastAPI backend. |

---

## Testing & Verification

```bash
# Backend unit test suite (133 tests)
cd backend
pytest -q

# Frontend type check, ESLint, and production build
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

---

## Project Structure

```text
assistive-ai-platform/
├── assets/
│   ├── banner.svg                  # README hero banner
│   └── logo.svg                    # Brand emblem
├── backend/
│   ├── app/
│   │   ├── api/                    # websocket.py, inference.py, ocr.py, vlm.py, tts.py
│   │   ├── core/                   # config.py, auth.py, geometry.py, rate_limit.py, metrics.py, validation.py
│   │   ├── models/                 # onnx_model.py (YOLOv8n wrapper)
│   │   ├── services/               # object_detection, ocr, vlm, tts, redis services
│   │   └── main.py                 # FastAPI entry point, lifespan, CORS, health, metrics
│   ├── tests/                      # 133 unit tests
│   └── requirements.txt
├── frontend/
│   ├── pages/                      # index.tsx, app.tsx, docs.tsx, about.tsx, _app.tsx, _document.tsx
│   ├── public/                     # favicon.svg, manifest.json
│   └── src/
│       ├── components/
│       │   ├── app/                # AppShell, CameraView, SpatialRadar, DetectionList, OCRPanel, StatsBar
│       │   ├── ui/                 # Badge, Button, Card, Separator, Slider, StatusIndicator, Switch, Tooltip
│       │   └── BrandMark.tsx, SiteHeader.tsx, SiteFooter.tsx
│       ├── lib/                    # types.ts, utils.ts
│       └── styles/                 # globals.css (Daylight Wayfinding + High-Contrast tokens)
├── PRODUCT.md                      # Product truth & accessibility requirements
├── DESIGN.md                       # Daylight Wayfinding Signal design system spec
└── docker-compose.yml
```

---

## Known Limitations

- Monocular distance estimation uses bounding-box height heuristics and is approximate, not lidar-accurate.
- Vision-Language captioning (BLIP/LLaVA) is slower on CPU (`0.5–5 s` on initial forced pass); use a GPU or smaller model for faster cadence.
- EasyOCR accuracy drops on curved, heavily stylized, or very low-contrast text.
- Mobile browsers require **HTTPS** (e.g., ngrok or Cloudflare Tunnel) or `localhost` for live camera and Web Speech API access.

## Roadmap

- Multi-language offline TTS synthesis (Coqui)
- Haptic proximity feedback via the mobile Vibration API
- Persistent cross-frame object tracking (DeepSORT)
- Hands-free voice command control
- On-device quantized vision-language reasoning

---

## Author

Built and maintained by **Shaswat Mishra** ([@shaswatmishra346-web](https://github.com/shaswatmishra346-web)).

## License

This project is open source under the **MIT License**.
