<p align="center">
  <img src="./assets/banner.svg" alt="Assistive AI Platform — Real-time computer vision, spatial audio, and haptic wayfinding" width="100%" />
</p>

<p align="center">
  <a href="https://github.com/shaswatmishra346-web/assistive-ai-platform/actions/workflows/ci.yml">
    <img src="https://github.com/shaswatmishra346-web/assistive-ai-platform/actions/workflows/ci.yml/badge.svg" alt="CI/CD Pipeline" />
  </a>
  <img src="https://img.shields.io/badge/Python-3.12-0E3A8A?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
  <img src="https://img.shields.io/badge/FastAPI-0.104+-0B6B3A?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js-14-111316?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 14" />
  <img src="https://img.shields.io/badge/ONNX_Runtime-YOLOv8n-0E3A8A?style=flat-square" alt="ONNX Runtime YOLOv8n" />
  <img src="https://img.shields.io/badge/Accessibility-WCAG_2.2_AA%2FAAA-FFD000?style=flat-square&labelColor=111316" alt="WCAG 2.2 AA/AAA" />
  <img src="https://img.shields.io/badge/Tests-133_Passing-0B6B3A?style=flat-square" alt="133 Unit Tests Passing" />
  <img src="https://img.shields.io/badge/License-MIT-37404C?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <strong>Turn a camera feed or photo into calm, prioritized spoken and haptic guidance — offline-first, no cloud account, no video leaving your device.</strong>
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#voice--keyboard-controls">Controls</a> ·
  <a href="#api--websocket-reference">API</a> ·
  <a href="#benchmarking--ci">Benchmarks &amp; CI</a> ·
  <a href="#project-structure">Structure</a>
</p>

---

## Why Assistive AI Platform?

Most vision demos stream every frame to a paid cloud API, flood users with repetitive narration, and fail when connectivity drops. **Assistive AI Platform** is engineered around the real constraints of blind and low-vision navigation:

- **Privacy & offline resilience:** Object detection, OCR, TTS, hazard alerts, and high-contrast rendering run locally — no account, no third-party video upload, and Redis is optional in development.
- **Zero audio spam:** Jaccard caption similarity filtering and object-delta tracking only speak when the scene actually changes or a hazard enters closer range.
- **Hands-free operation:** Speak naturally in **English or Hindi**, trigger haptic hazard patterns on mobile, or drive every control from the keyboard.
- **Real-time stability on CPU hardware:** A latest-frame-wins single-slot WebSocket buffer paired with client-side backpressure eliminates stale frame lag even without a GPU.

---

## Features

| Capability | Implementation | What It Delivers |
| :--- | :--- | :--- |
| **Object Detection** | YOLOv8n (ONNX Runtime) | Detects 80+ everyday COCO object classes with pixel-aligned canvas bounding boxes and confidence bars. |
| **Spatial Guidance** | Monocular geometry heuristic | Maps detections to `LEFT` / `AHEAD` / `RIGHT` directional zones with approximate distance in meters. |
| **Scene Description** | BLIP / LLaVA + fallback chain | Natural-language scene captions with graceful degradation: `VLM → Detection Summary → Static`. |
| **Text Recognition (OCR)** | EasyOCR + post-correction | Reads signs, doors, and labels with digit/letter cleanup, polygon overlays, preserved high confidence scores, and one-tap copy. |
| **Hazard Priority Alerts** | Proximity & approach-rate engine | Debounced assertive voice warnings for close or rapidly approaching people and vehicles (`< 1.0 m` / rapid approach). |
| **Haptic Feedback** | Mobile Vibration API | Distinct distance-tiered pulse patterns (`< 1.0 m` urgent triple-pulse, `< 1.5 m` double-pulse, `35 ms` UI ack). |
| **Hands-Free Voice Control** | Web Speech Recognition API | Continuous English (`en-IN`) and Hindi (`hi-IN`) voice commands for describing, reading, pausing, muting, and contrast switching. |
| **Bilingual Speech Mode** | `EN` / `HI` locale engine | Localized object announcements (`left/ahead/right` ↔ `बाएं/सामने/दाएं`), phrases, and automatic browser voice selection. |
| **Anti-Spam Change Filter** | Jaccard similarity & object delta | Suppresses repetitive caption jitter; announces only meaningful scene shifts (`≥ 35%` change) or newly entering / approaching objects. |
| **Dual TTS Output** | Web Speech API & `pyttsx3` | Instant zero-latency browser speech with rate, volume, mute, and immediate interrupt, plus a server-side priority queue. |
| **Photo Upload Mode** | Built-in client pipeline | Test detection, OCR, and scene description on any desktop without a webcam. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend (Next.js 14 + TypeScript)"]
        CAM["Webcam / Photo Upload\n(JPEG + Backpressure)"]
        VOICE["Voice Commands\n(EN / HI Speech API)"]
        UI["Wayfinding UI\nCanvas + Spatial Field"]
        FILTER["Anti-Spam Filter\nJaccard + Object Delta"]
        OUT["Web Speech TTS\n+ Haptic Vibration"]
    end

    subgraph Server ["Backend (FastAPI + Uvicorn)"]
        WS["WebSocket /ws/{client_id}\nLatest-Frame-Wins Buffer"]
        POOL["ThreadPoolExecutor\nParallel Non-Blocking"]
        YOLO["YOLOv8n ONNX\nEvery Frame"]
        OCR["EasyOCR\nThrottled (1.2s / Force)"]
        VLM["BLIP / LLaVA\nThrottled (2.0s / Force)"]
        ALERT["Hazard Engine\nProximity + Approach"]
    end

    CAM -- "base64 JPEG" --> WS
    VOICE --> UI
    WS --> POOL
    POOL --> YOLO
    POOL -. "1.2s / force_describe" .-> OCR
    POOL -. "2.0s / force_describe" .-> VLM
    YOLO --> ALERT
    YOLO --> WS
    OCR --> WS
    VLM --> WS
    ALERT --> WS
    WS -- "JSON + FPS + latency_ms" --> UI
    UI --> FILTER
    FILTER --> OUT
```

### Reliability & Performance Design

- **Latest-frame-wins streaming:** Backend replaces any unread buffered frame with the newest one (keeping `force_describe` sticky) while the frontend waits on `frameInFlightRef` (with a 6 s safety timeout) — preventing queue pileups on CPU-only machines.
- **Ref-stabilized WebSocket lifecycle:** Toggling haptics, locale, or audio settings never drops or reconnects the live socket.
- **Lazy model initialization:** API routers resolve services inside handlers instead of at import time, and `/health` inspects loaded singletons without triggering downloads — allowing clean, immediate startup in Docker or offline environments.
- **Observability:** Structured JSON logging with ISO UTC `timestamp`, `severity`, `component`, and `request_id` correlation, plus Prometheus metrics at `/metrics`.
- **Security defaults:** Base64 and decoded frame-size validation, image dimension/aspect-ratio sanity checks, JWT access/refresh token helpers with optional Redis blacklist, CORS origin allowlisting, and optional token-bucket HTTP rate limiting.

---

## Interface & Accessibility

Built on the **Daylight Wayfinding Signal** design system (documented in [`DESIGN.md`](./DESIGN.md) and [`PRODUCT.md`](./PRODUCT.md)):

- **Default Daylight theme:** `#F3F4F0` enamel ground, `#0E3A8A` transit-cobalt bars, and `#FFD000` tactile signal highlights for readability outdoors and on bright projectors.
- **High-Contrast Mode (`H`):** Pure `#000000` / `#FFFFFF` / `#FFE500` AAA plates with 2 px borders, persisted in `localStorage`.
- **Self-hosted offline fonts:** **Archivo** (display), **Atkinson Hyperlegible** (Braille Institute low-vision body face keeping `I / l / 1` and `O / 0` distinct), and **JetBrains Mono** (telemetry, keycaps, API specs).
- **Interactive Guidance Board:** Clickable `Crosswalk`, `Corridor`, and `Door Sign` sample scenes on `/` powered by live browser speech synthesis.
- **Screen-reader & motion care:** Single `<main>` landmark, skip links, assertive ARIA live regions for proximity alerts, polite regions for descriptions/telemetry, and `prefers-reduced-motion` support.

---

## Voice & Keyboard Controls

### Keyboard Shortcuts (`/app`)

| Key | Action |
| :--- | :--- |
| `D` | Force-generate and speak current scene description (`force_describe: true`) |
| `O` | Announce detected objects sorted by nearest distance |
| `R` | Read all recognized OCR text aloud |
| `Space` | Pause / resume live camera streaming |
| `M` | Mute / unmute speech output |
| `H` | Toggle WCAG AAA high-contrast mode |
| `?` | Open keyboard shortcuts reference modal |
| `Esc` | Stop speaking immediately or close modal |

### Hands-Free Voice Commands (`/app`)

Enable the microphone toggle to control the assistant hands-free in English or Hindi:

| Action | English Phrases | Hindi Phrases |
| :--- | :--- | :--- |
| **Describe scene** | `describe`, `scene`, `ahead`, `look`, `what do you see` | `batao`, `dikhao`, `बताओ`, `दिखाओ` |
| **Announce objects** | `object`, `objects`, `obstacle`, `around`, `detect` | `kya hai`, `aaspas`, `आसपास` |
| **Read visible text** | `read`, `ocr`, `text`, `sign`, `label` | `padho`, `likha`, `पढ़ो`, `लिखा` |
| **Pause stream** | `pause`, `freeze` | `thehro`, `ठहरो` |
| **Resume stream** | `resume`, `continue`, `go live`, `start` | `chalu`, `चालू` |
| **Mute audio** | `mute`, `quiet`, `silence` | `chup`, `shant`, `चुप`, `शांत` |
| **Unmute audio** | `unmute`, `sound on`, `audio on` | `awaaz`, `आवाज़` |
| **Toggle contrast** | `high contrast`, `contrast` | — |
| **Stop speaking** | `stop`, `cancel` | `ruko`, `band`, `रुको`, `बंद` |

---

## Quick Start

### Prerequisites

- **Python** `3.12` (3.11+ supported)
- **Node.js** `20` (18+ supported) and `npm`
- *(Optional)* **Redis** for shared token blacklisting and caching (automatically falls back to in-memory storage in development)

### Option 1: Local Development

**1. Clone the repository**

```bash
git clone https://github.com/shaswatmishra346-web/assistive-ai-platform.git
cd assistive-ai-platform
```

**2. Start the backend (FastAPI)**

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
venv\Scripts\Activate.ps1
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env and set SECRET_KEY (generate with: openssl rand -hex 32)

uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**3. Start the frontend (Next.js 14)**

```bash
cd frontend
npm install
# Create frontend/.env.local with:
# NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
npm run dev
```

Open **`http://localhost:3000`** or jump straight to the live assistant at **`http://localhost:3000/app`**.

> **Convenience scripts:** Root-level launchers are included for both platforms — `start_all.bat`, `start_backend.bat`, `start_frontend.bat` (Windows) and `start_all.sh`, `start_backend.sh`, `start_frontend.sh` (macOS/Linux).

> **Offline model note:** On first run with internet access, the backend loads the BLIP captioning model (~500 MB) and EasyOCR weights. Place `yolov8n.onnx` under `MODEL_BASE_PATH` (or `backend/app/models/`) for detection, and set `VLM_LOCAL_MODEL_PATH` for air-gapped VLM inference.

### Option 2: Docker Compose

```bash
cp backend/.env.example backend/.env
# Edit backend/.env and set a strong SECRET_KEY

docker compose up --build -d
```

| Service | URL |
| :--- | :--- |
| Frontend | `http://localhost:3000` |
| Backend API & Swagger UI | `http://localhost:8000/docs` |
| Health Check | `http://localhost:8000/health` |
| Prometheus Metrics | `http://localhost:8000/metrics` |

> **Mobile camera testing:** Mobile browsers require **HTTPS** (or `localhost`) for live webcam and speech APIs. Expose local ports through a tunnel (e.g., Cloudflare Tunnel or ngrok) and set `TUNNEL_HOST` in `backend/.env` for dev CORS/WebSocket allowance.

---

## API & WebSocket Reference

### REST Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/` | Public | Service metadata and available routes. |
| `GET` | `/health` | Public | Non-blocking health report for YOLO, OCR, VLM, TTS, and Redis. |
| `GET` | `/metrics` | Public | Prometheus metrics (latency, FPS, fallbacks, alerts, SLA violations). |
| `POST` | `/api/detect` | Bearer | YOLOv8n detection on a base64 JPEG with distance & direction. |
| `POST` | `/api/ocr` | Bearer | EasyOCR recognition with post-correction and quadrilateral polygons. |
| `POST` | `/api/describe` | Bearer | BLIP/LLaVA scene description with quality score & fallback chain. |
| `GET` | `/api/status` | Public / Bearer | Current VLM (and TTS) service status and performance statistics. |
| `POST` | `/api/warmup` | Public | Warm up the VLM model to lower first-request latency. |
| `POST` | `/api/speak` | Bearer | Queue text on server-side `pyttsx3` TTS engine. |
| `POST` | `/api/speak/emergency` | Bearer | Interrupt and speak highest-priority emergency text. |
| `POST` | `/api/stop` | Bearer | Stop TTS playback and clear queue. |
| `WS` | `/ws/{client_id}` | Optional (dev) | Real-time streaming inference pipeline (`?token=<jwt>` in production). |

### WebSocket Protocol (`WS /ws/{client_id}`)

**Client → Server (Frame)**

```json
{
  "frame": "<base64_jpeg>",
  "timestamp": 1734880000.12,
  "client_id": "client_abc123",
  "force_describe": false
}
```

**Client → Server (Heartbeat)**

```json
{ "type": "ping" }
```

Responds immediately with `{ "type": "pong", "timestamp": 1734880000.25 }`.

**Server → Client (Inference Payload)**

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
      "original_confidence": 0.94,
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

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `SECRET_KEY` | Yes | — | Minimum 32-char random secret (`openssl rand -hex 32`). |
| `ENVIRONMENT` | No | `development` | `development`, `staging`, or `production`. |
| `MODEL_BASE_PATH` | No | `/app/models` | Directory containing `yolov8n.onnx` (falls back to `backend/app/models`). |
| `VLM_MODEL_NAME` | No | `Salesforce/blip-image-captioning-base` | HuggingFace model ID for captioning. |
| `VLM_LOCAL_MODEL_PATH` | No | `""` | Optional local model folder for offline/air-gapped use. |
| `VLM_LOAD_TIMEOUT` | No | `120` | Seconds before timing out VLM model loading. |
| `HF_HUB_OFFLINE` | No | unset | Set to `1` to skip eager HuggingFace/EasyOCR network downloads. |
| `OCR_LANGUAGES` | No | `en` | Comma-separated / JSON list of EasyOCR language codes. |
| `OCR_GPU` | No | `false` | Enable CUDA for EasyOCR when available. |
| `REDIS_HOST` / `REDIS_PORT` | No | `localhost:6379` | Optional cache and token-blacklist store. |
| `ALLOWED_ORIGINS` | No | localhost dev | Allowed CORS & WebSocket origins in production. |
| `TUNNEL_HOST` | No | unset | Optional tunnel hostname allowed for mobile HTTPS dev testing. |
| `RATE_LIMIT_ENABLED` | No | `false` | Enables token-bucket HTTP rate limiting (`429`). |
| `MAX_FRAME_SIZE_BYTES` | No | `512000` | Maximum decoded frame size (500 KB). |
| `LOG_LEVEL` / `LOG_FORMAT` | No | `INFO` / `json` | Structured JSON logging configuration. |

### Frontend (`frontend/.env.local`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NEXT_PUBLIC_BACKEND_URL` | Yes | `http://localhost:8000` | Base HTTP/WS URL for the FastAPI backend. |

---

## Benchmarking & CI

### Reproducible Benchmarks

Measure real **Avg / P50 / P95 latency**, **FPS**, and **sequential vs. parallel (`ThreadPoolExecutor`) speedup** on your hardware:

```bash
cd backend

# Detection + OCR pipeline benchmark
python scripts/benchmark.py --image path/to/sample.jpg --runs 10

# Include BLIP/LLaVA VLM pass and export a Markdown report
python scripts/benchmark.py --image path/to/sample.jpg --runs 10 --include-vlm --output benchmark_report.md

# Dedicated OCR CER/WER benchmark
python scripts/ocr_benchmark.py
```

### Tests & Static Checks

```bash
# Backend: lint, type check, and 133 unit tests
cd backend
ruff check app/ tests/
mypy app/ --ignore-missing-imports
pytest -q

# Frontend: type check, lint, and production build
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

### CI/CD Pipeline (`.github/workflows/ci.yml`)

Every push and pull request runs 4 automated jobs:

| Job | Checks Run |
| :--- | :--- |
| **Backend Tests** | `ruff check`, `mypy app/ --ignore-missing-imports`, `pytest` (133 tests) on Python 3.12 |
| **Frontend Tests** | `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build` on Node 20 |
| **Security Scan** | Trivy filesystem vulnerability scan (`CRITICAL`, `HIGH`) |
| **Docker Build** | Builds backend & frontend images and runs live container smoke tests (`/health` & `/`) |

---

## Project Structure

```text
assistive-ai-platform/
├── .github/workflows/ci.yml        # Automated CI/CD (Backend, Frontend, Security, Docker)
├── assets/
│   ├── banner.svg                  # README hero banner
│   └── logo.svg                    # Brand emblem
├── backend/
│   ├── app/
│   │   ├── api/                    # websocket.py, inference.py, ocr.py, vlm.py, tts.py
│   │   ├── core/                   # auth, config, geometry, metrics, rate_limit, request_id, structured_logging, validation
│   │   ├── models/                 # onnx_model.py (YOLOv8n ONNX wrapper)
│   │   ├── services/               # object_detection, ocr, vlm, tts, redis services
│   │   └── main.py                 # FastAPI app, lifespan, CORS, health, metrics
│   ├── scripts/
│   │   ├── benchmark.py            # Avg/P50/P95 latency & parallel speedup benchmark
│   │   └── ocr_benchmark.py        # CER/WER OCR evaluation script
│   ├── tests/                      # 133 unit tests (auth, config, emergency, geometry, OCR, offline, rate limit, TTS, VLM)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── pages/                      # index.tsx, app.tsx, docs.tsx, about.tsx, _app.tsx, _document.tsx
│   ├── public/                     # favicon.svg, manifest.json
│   ├── src/
│   │   ├── components/
│   │   │   ├── app/                # AppShell, CameraView, DetectionCard, DetectionList, OCRPanel, SceneDescriptionPanel, SpatialRadar, StatsBar
│   │   │   ├── ui/                 # Badge, Button, Card, Input, Separator, Slider, StatusIndicator, Switch, Tooltip
│   │   │   └── BrandMark.tsx, SiteHeader.tsx, SiteFooter.tsx
│   │   ├── hooks/                  # useVoiceCommands.ts, useHapticFeedback.ts
│   │   ├── lib/                    # changeDetection.ts, speechLocale.ts, fonts.ts, types.ts, utils.ts
│   │   └── styles/                 # globals.css (Daylight Wayfinding + High-Contrast AAA tokens)
│   ├── Dockerfile
│   └── package.json
├── DESIGN.md                       # Daylight Wayfinding Signal design system specification
├── PRODUCT.md                      # Product requirements & accessibility guarantees
├── docker-compose.yml              # Full stack (frontend, backend, optional Redis)
├── pyproject.toml                  # Ruff & mypy configuration
└── start_*.bat / start_*.sh        # Local convenience launchers
```

---

## Known Limitations

- **Approximate distance:** Monocular bounding-box height heuristics estimate relative distance — not lidar-accurate depth.
- **CPU latency for VLM:** BLIP/LLaVA scene captioning is slower on CPU (`~1–5 s` on forced passes); a GPU or smaller model improves cadence.
- **OCR edge cases:** Accuracy drops on curved, heavily stylized, or very low-contrast text.
- **Browser API requirements:** Live camera and Speech Recognition require `localhost` or **HTTPS**; `SpeechRecognition` availability varies across mobile browsers.

## Roadmap

- [x] Real-time YOLOv8n ONNX detection with spatial guidance & proximity alerts
- [x] EasyOCR with post-correction & BLIP/LLaVA fallback chain
- [x] Hands-free voice commands (English & Hindi)
- [x] Haptic proximity alerts (mobile Vibration API)
- [x] Anti-spam scene change detection (Jaccard + object delta)
- [x] Bilingual EN/HI speech announcements
- [x] Reproducible latency/FPS benchmark script
- [x] Full CI/CD pipeline (lint, types, 133 tests, Trivy, Docker smoke tests)
- [ ] Persistent cross-frame object tracking (DeepSORT / ByteTrack)
- [ ] Fully offline multi-language TTS synthesis (Coqui / Piper)
- [ ] Quantized on-device vision-language reasoning

---

## Author

Built and maintained by **Shaswat Mishra** ([@shaswatmishra346-web](https://github.com/shaswatmishra346-web)).

## License

This project is open source under the **MIT License**.
