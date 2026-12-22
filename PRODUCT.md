# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Blind and low-vision individuals using a phone or laptop camera to identify nearby obstacles, read signs/text, and hear concise spoken scene summaries.
- **Secondary audiences:** Orientation & Mobility (O&M) trainers, caregivers, and university final-year project evaluators viewing the platform live on a desktop projector or mobile browser.

## Product Purpose

Assistive AI Platform turns a live camera feed (or uploaded photo) into prioritized spoken environmental guidance: what objects are present, roughly how far and in which direction they sit, what text is visible, and whether any hazard is dangerously close. Success means a visitor can understand the system within seconds on a projector, test it reliably with or without a webcam, and operate every critical control by keyboard, touch, or screen reader.

## Positioning

Combines real-time YOLOv8n (ONNX) object detection, EasyOCR with text post-correction, BLIP/LLaVA vision-language scene captioning with offline template fallback, and Web Speech API priority audio alerts inside one local, offline-first FastAPI + Next.js web app — no cloud account, no subscription, and no video leaving the device.

## Operating Context

- Used both outdoors/indoors on mobile phones (rear camera, daylight and indoor lighting) and indoors on desktop/laptop screens during final-year viva evaluations and live projector demos.
- Also operated without a webcam via photo upload fallback (`Upload Photo to Analyze`).
- Backend runs locally on `http://localhost:8000` (FastAPI + Uvicorn + WebSocket `/ws/{client_id}`); frontend runs on `http://localhost:3000` (Next.js 14 Pages Router).

## Capabilities and Constraints

- Confirmed working endpoints: `GET /health`, `GET /metrics`, `POST /api/detect`, `POST /api/ocr`, `POST /api/describe`, `POST /api/speak`, `WS /ws/{client_id}` (supports `force_describe: true`, returns real `latency_ms`, `fps`, `frame_width`, `frame_height`, detections, OCR, caption, and emergency alerts).
- Confirmed frontend features to preserve: live WebSocket streaming, pixel-aligned bounding-box and OCR polygon overlays, static photo upload analysis, spatial Left/Center/Right guidance strip, Web Speech TTS with rate/volume/mute/stop, auto-describe toggle, persisted high-contrast mode, full keyboard shortcuts (`D`, `O`, `R`, `Space`, `M`, `H`, `?`, `Esc`), and `/docs` + `/about` pages.
- Known limitations (must not be hidden or misrepresented): distance is approximate monocular height estimation; BLIP captioning on CPU takes ~0.5–5s on first forced pass and is throttled every ~2s; Redis is optional (in-memory fallback); live mobile camera requires HTTPS or localhost.

## Brand Commitments

- Name: **Assistive AI Platform** (short mark: **Assistive AI**).
- Tone: calm, concise, direct, honest under urgency — never sensational or hype-driven.
- Binding visual requirement: genuine accessibility-first legibility for both daylight/projector viewing and true high-contrast low-vision mode.

## Evidence on Hand

- Working local backend & test suite: `C:\Users\shasw\assistive-ai-platform\backend` (133 passing unit tests).
- Test images in repo root: `test_valid.jpg`, `test_image.jpg`.
- Repository URL: `https://github.com/shaswatmishra346-web/visually-impaired-ai-assistant`.
- No customer testimonials, commercial pricing, or benchmark claims beyond the documented architecture — never fabricate them.

## Product Principles

1. **Spatial clarity first:** Direction (Left / Center / Right) and proximity tier (Alert / Near / Clear) read faster than raw coordinates.
2. **Audio and visual parity:** Every visual insight is immediately speakable, and every spoken alert shows a crisp visible state.
3. **Calm under urgency:** Hazard warnings interrupt clearly and concisely without noisy blinking clutter.
4. **Honest offline resilience:** When a camera, Redis, or VLM is unavailable, the UI states why clearly and offers the fallback path (photo upload, template description).
5. **Real-world legibility:** Strong contrast, generous touch targets (`≥ 44px`), and distinct character shapes come before decorative ornament.

## Accessibility & Inclusion

- Target standard: **WCAG 2.2 AA** default, **WCAG AAA** in High-Contrast mode (`#000000` / `#FFFFFF` / `#FFE500`).
- Full keyboard operability with crisp visible focus rings, skip links, single semantic `<main>` landmark, assertive ARIA live region for proximity hazards, polite live region for descriptions/telemetry, and `prefers-reduced-motion` support.
- Distinct low-vision-friendly body typeface (**Atkinson Hyperlegible**) so `I`, `l`, `1`, `0`, `O` remain unmistakable.
