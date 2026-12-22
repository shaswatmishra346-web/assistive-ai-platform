import Head from 'next/head'
import Link from 'next/link'
import { ArrowRight, Terminal } from 'lucide-react'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'

const ENDPOINTS = [
  { method: 'GET', path: '/health', desc: 'Health status for YOLO, OCR, VLM, TTS, and Redis.' },
  { method: 'GET', path: '/metrics', desc: 'Prometheus metrics endpoint for latency, FPS, and fallback telemetry.' },
  { method: 'POST', path: '/api/detect', desc: 'Object detection on a base64 JPEG image with distance and direction.' },
  { method: 'POST', path: '/api/ocr', desc: 'EasyOCR text recognition with post-correction and bounding polygons.' },
  { method: 'POST', path: '/api/describe', desc: 'BLIP / LLaVA scene description with template & static fallback chain.' },
  { method: 'POST', path: '/api/speak', desc: 'Server-side pyttsx3 speech synthesis queue.' },
  { method: 'WS', path: '/ws/{client_id}', desc: 'Real-time streaming returning detections, OCR, caption, alerts, FPS & latency.' },
]

const ENV_VARS = [
  { name: 'SECRET_KEY', req: 'Required', note: '32+ char JWT signing secret (openssl rand -hex 32).' },
  { name: 'ENVIRONMENT', req: 'Optional', note: 'development (default), staging, or production.' },
  { name: 'MODEL_BASE_PATH', req: 'Optional', note: 'Directory containing yolov8n.onnx (auto-falls back to backend/app/models).' },
  { name: 'VLM_MODEL_NAME', req: 'Optional', note: 'HuggingFace model ID (default: Salesforce/blip-image-captioning-base).' },
  { name: 'VLM_LOCAL_MODEL_PATH', req: 'Optional', note: 'Local directory for fully offline VLM inference.' },
  { name: 'REDIS_HOST / REDIS_PORT', req: 'Optional', note: 'Token blacklist & cache store (falls back cleanly to memory).' },
  { name: 'NEXT_PUBLIC_BACKEND_URL', req: 'Frontend', note: 'Backend HTTP/WS base URL (e.g., http://localhost:8000).' },
]

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <Head>
        <title>Documentation — Assistive AI Platform</title>
      </Head>
      <SiteHeader />

      <main className="container-custom py-12 lg:py-16">
        <div className="max-w-3xl border-b-2 border-border-strong pb-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Documentation
          </h1>
          <p className="mt-3 text-base leading-relaxed text-text-secondary">
            Everything required to run Assistive AI locally, connect mobile cameras, or integrate
            with the FastAPI vision endpoints.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <nav className="sticky top-24 space-y-1 text-sm font-bold" aria-label="Documentation sections">
              <a href="#quick-start" className="block rounded-lg px-3 py-2 text-text-secondary hover:bg-bg-secondary hover:text-cobalt">
                Quick Start
              </a>
              <a href="#api" className="block rounded-lg px-3 py-2 text-text-secondary hover:bg-bg-secondary hover:text-cobalt">
                API Reference
              </a>
              <a href="#websocket" className="block rounded-lg px-3 py-2 text-text-secondary hover:bg-bg-secondary hover:text-cobalt">
                WebSocket Protocol
              </a>
              <a href="#config" className="block rounded-lg px-3 py-2 text-text-secondary hover:bg-bg-secondary hover:text-cobalt">
                Environment Variables
              </a>
              <a href="#testing" className="block rounded-lg px-3 py-2 text-text-secondary hover:bg-bg-secondary hover:text-cobalt">
                Testing &amp; Checks
              </a>
            </nav>
          </aside>

          <div className="space-y-10 lg:col-span-9">
            <section id="quick-start" className="sign-plate p-6 sm:p-8">
              <div className="flex items-center gap-2.5">
                <Terminal className="h-5 w-5 text-cobalt" aria-hidden="true" />
                <h2 className="font-display text-xl font-extrabold text-text-primary">Quick Start</h2>
              </div>
              <p className="mt-2 text-sm text-text-secondary">
                Run both services locally on Windows, macOS, or Linux. Redis is optional in
                development mode.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="mb-1.5 text-xs font-bold text-text-primary">1. Start Backend (FastAPI)</p>
                  <pre className="overflow-x-auto rounded-xl border-2 border-border-strong bg-[#15181E] p-4 font-mono text-xs leading-relaxed text-[#F3F4F0]">
{`cd backend
python -m venv venv
venv\\Scripts\\activate        # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`}
                  </pre>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-bold text-text-primary">2. Start Frontend (Next.js 14)</p>
                  <pre className="overflow-x-auto rounded-xl border-2 border-border-strong bg-[#15181E] p-4 font-mono text-xs leading-relaxed text-[#F3F4F0]">
{`cd frontend
npm install
npm run dev                  # http://localhost:3000`}
                  </pre>
                </div>
              </div>
            </section>

            <section id="api" className="sign-plate p-6 sm:p-8">
              <h2 className="font-display text-xl font-extrabold text-text-primary">API Reference</h2>
              <p className="mt-2 text-sm text-text-secondary">
                Interactive Swagger docs are served at{' '}
                <code className="rounded bg-bg-secondary px-1.5 py-0.5 font-mono text-xs font-semibold text-cobalt">
                  http://localhost:8000/docs
                </code>
                .
              </p>
              <div className="mt-5 divide-y divide-border-default overflow-hidden rounded-xl border-2 border-border-default bg-bg-tertiary">
                {ENDPOINTS.map((ep) => (
                  <div
                    key={ep.path}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <span className="inline-flex w-14 shrink-0 justify-center rounded bg-cobalt px-2 py-0.5 font-mono text-[11px] font-semibold text-cobalt-ink">
                      {ep.method}
                    </span>
                    <code className="shrink-0 font-mono text-xs font-semibold text-text-primary sm:w-44">
                      {ep.path}
                    </code>
                    <p className="text-xs text-text-secondary">{ep.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="websocket" className="sign-plate p-6 sm:p-8">
              <h2 className="font-display text-xl font-extrabold text-text-primary">
                WebSocket Protocol
              </h2>
              <p className="mt-2 text-sm text-text-secondary">
                Frames are sent as base64 JPEG (max 500KB decoded) over{' '}
                <code className="rounded bg-bg-secondary px-1.5 py-0.5 font-mono text-xs font-semibold text-cobalt">
                  /ws/&#123;client_id&#125;
                </code>
                . Pass <code className="font-mono text-xs font-semibold text-cobalt">force_describe: true</code>{' '}
                to bypass frame deduplication and force a fresh scene summary.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-xl border-2 border-border-strong bg-[#15181E] p-4 font-mono text-xs leading-relaxed text-[#E5E9F0]">
{`// Client -> Server
{
  "frame": "<base64_jpeg>",
  "timestamp": 1734880000.12,
  "client_id": "client_abc123",
  "force_describe": false
}

// Server -> Client
{
  "detections": [
    { "bbox": [x1,y1,x2,y2], "label": "person", "confidence": 0.91, "distance": 2.1, "direction": "center" }
  ],
  "ocr_results": [{ "text": "EXIT", "confidence": 0.94, "bbox": [...] }],
  "scene_description": "A person standing in a hallway near an exit sign.",
  "vlm_source": "blip",
  "vlm_fallback": false,
  "emergency_alerts": [],
  "latency_ms": 48.2,
  "fps": 14.8,
  "frame_width": 640,
  "frame_height": 480
}`}
              </pre>
            </section>

            <section id="config" className="sign-plate p-6 sm:p-8">
              <h2 className="font-display text-xl font-extrabold text-text-primary">
                Environment Variables
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b-2 border-border-strong text-text-primary">
                      <th className="pb-2.5 pr-4 font-bold">Variable</th>
                      <th className="pb-2.5 pr-4 font-bold">Scope</th>
                      <th className="pb-2.5 font-bold">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {ENV_VARS.map((v) => (
                      <tr key={v.name}>
                        <td className="py-3 pr-4 font-mono font-semibold text-text-primary">{v.name}</td>
                        <td className="py-3 pr-4 font-bold text-cobalt">{v.req}</td>
                        <td className="py-3 text-text-secondary">{v.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section id="testing" className="sign-plate p-6 sm:p-8">
              <h2 className="font-display text-xl font-extrabold text-text-primary">
                Testing &amp; Verification
              </h2>
              <pre className="mt-4 overflow-x-auto rounded-xl border-2 border-border-strong bg-[#15181E] p-4 font-mono text-xs leading-relaxed text-[#F3F4F0]">
{`# Backend unit tests (133 passing)
cd backend && pytest

# Frontend type check, lint, and production build
cd frontend && npx tsc --noEmit && npm run lint && npm run build`}
              </pre>
              <div className="mt-6">
                <Link href="/app" className="btn-primary">
                  <span>Open Live Assistant</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
