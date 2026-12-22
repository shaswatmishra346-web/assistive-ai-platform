import Head from 'next/head'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Cpu, Eye, ShieldCheck, Volume2 } from 'lucide-react'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'

const LIMITATIONS = [
  'Distance estimates use monocular bounding-box height heuristics and are approximate.',
  'Vision-Language captioning (BLIP / LLaVA) can take 0.5–5s on CPU without a GPU.',
  'EasyOCR accuracy drops on curved, heavily stylized, or very low-contrast text.',
  'Mobile browsers require HTTPS for live camera and Web Speech API access.',
]

const ROADMAP = [
  'Multi-language offline TTS synthesis (Coqui)',
  'Haptic proximity feedback via mobile Vibration API',
  'Persistent object tracking across frames (DeepSORT)',
  'Hands-free voice command control',
  'On-device quantized vision-language reasoning',
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <Head>
        <title>Architecture — Assistive AI Platform</title>
      </Head>
      <SiteHeader />

      <main className="container-custom py-12 lg:py-16">
        <div className="max-w-3xl border-b-2 border-border-strong pb-8">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            Built for clarity, speed, and visual independence.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-text-secondary">
            Assistive AI Platform is a real-time multimodal computer vision system designed to help
            blind and low-vision users navigate unfamiliar spaces through concise, prioritized audio
            guidance — running locally without cloud lock-in or accounts.
          </p>
        </div>

        {/* Architecture Diagram */}
        <section className="mt-10" aria-labelledby="arch-title">
          <h2 id="arch-title" className="font-display text-2xl font-extrabold text-text-primary">
            System Architecture
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Non-blocking parallel inference inside FastAPI keeps real-time frame streaming responsive.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="sign-plate p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cobalt-soft text-cobalt">
                <Eye className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-extrabold text-text-primary">
                Client Layer — Next.js 14
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                Captures camera frames or uploaded photos, renders pixel-aligned bounding-box and
                OCR overlays, and speaks prioritized guidance via Web Speech API.
              </p>
            </div>

            <div className="rounded-2xl border-2 border-cobalt bg-cobalt-soft p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cobalt text-signal">
                <Cpu className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-extrabold text-text-primary">
                Inference Hub — FastAPI
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                Streams frames over WebSocket with bounded backpressure, runs YOLOv8n and EasyOCR
                in parallel inside a thread pool, and throttles BLIP/LLaVA captioning.
              </p>
            </div>

            <div className="sign-plate p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-status-success-bg text-status-success">
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-base font-extrabold text-text-primary">
                Safety &amp; Fallback Chain
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                Debounced proximity and approach-rate hazard alerts trigger immediately. Descriptions
                degrade gracefully: VLM → Detection Template → Static message.
              </p>
            </div>
          </div>
        </section>

        {/* Limitations & Roadmap */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <section className="sign-plate p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-status-warning">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-extrabold text-text-primary">
                Known Limitations
              </h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-text-secondary">
              {LIMITATIONS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    className="mt-2 h-2 w-2 shrink-0 rounded-full bg-status-warning"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="sign-plate p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-status-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-lg font-extrabold text-text-primary">Roadmap</h2>
            </div>
            <ul className="mt-4 space-y-3 text-sm text-text-secondary">
              {ROADMAP.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-cobalt"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-3">
          <Link href="/app" className="btn-primary">
            <span>Open Live Assistant</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/docs" className="btn-secondary">
            Read Documentation
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
