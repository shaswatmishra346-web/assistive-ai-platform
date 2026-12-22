import * as React from 'react'
import Head from 'next/head'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  CheckCircle2,
  Compass,
  Contrast,
  Cpu,
  Eye,
  FileText,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  WifiOff,
} from 'lucide-react'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { cn } from '@/lib/utils'

interface DemoScene {
  id: 'crosswalk' | 'corridor' | 'doorway'
  label: string
  spoken: string
  latencyMs: number
  source: string
  zones: {
    left: { status: 'clear' | 'near' | 'alert'; title: string; detail: string }
    center: { status: 'clear' | 'near' | 'alert'; title: string; detail: string }
    right: { status: 'clear' | 'near' | 'alert'; title: string; detail: string }
  }
  boxes: Array<{
    label: string
    distance: string
    tone: 'alert' | 'near' | 'clear' | 'ocr'
    x: number
    y: number
    w: number
    h: number
  }>
}

const DEMO_SCENES: DemoScene[] = [
  {
    id: 'crosswalk',
    label: 'Crosswalk',
    spoken:
      'Warning: car at 1.2 meters on the right. Person waiting 2.8 meters ahead. Stop sign detected on the left.',
    latencyMs: 62,
    source: 'BLIP + YOLOv8n',
    zones: {
      left: { status: 'near', title: 'Stop sign', detail: '2.4 m · sign' },
      center: { status: 'near', title: 'Person', detail: '2.8 m · waiting' },
      right: { status: 'alert', title: 'Car', detail: '1.2 m · alert' },
    },
    boxes: [
      { label: 'STOP SIGN · 2.4m', distance: '2.4m', tone: 'near', x: 6, y: 18, w: 20, h: 36 },
      { label: 'PERSON · 2.8m', distance: '2.8m', tone: 'near', x: 39, y: 26, w: 18, h: 48 },
      { label: 'CAR · 1.2m', distance: '1.2m', tone: 'alert', x: 63, y: 40, w: 32, h: 40 },
      { label: 'OCR: "WAIT"', distance: '', tone: 'ocr', x: 10, y: 60, w: 18, h: 12 },
    ],
  },
  {
    id: 'corridor',
    label: 'Corridor',
    spoken:
      'Indoor hallway with a chair at 1.3 meters on the right. Exit sign reads EXIT on the left wall. Path straight ahead is clear.',
    latencyMs: 48,
    source: 'BLIP + EasyOCR',
    zones: {
      left: { status: 'clear', title: 'EXIT sign', detail: 'OCR · 94% conf' },
      center: { status: 'clear', title: 'Path clear', detail: '3.6 m+ open' },
      right: { status: 'alert', title: 'Chair', detail: '1.3 m · alert' },
    },
    boxes: [
      { label: 'OCR: "EXIT"', distance: '', tone: 'ocr', x: 9, y: 16, w: 22, h: 14 },
      { label: 'PERSON · 4.1m', distance: '4.1m', tone: 'clear', x: 43, y: 28, w: 13, h: 34 },
      { label: 'CHAIR · 1.3m', distance: '1.3m', tone: 'alert', x: 69, y: 46, w: 24, h: 36 },
    ],
  },
  {
    id: 'doorway',
    label: 'Door Sign',
    spoken:
      'Doorway ahead labeled Room 204 Lab. Handle is center-right within arm reach. No moving hazards nearby.',
    latencyMs: 54,
    source: 'EasyOCR + Template',
    zones: {
      left: { status: 'clear', title: 'Wall clear', detail: 'No obstacle' },
      center: { status: 'near', title: 'Door · 204', detail: '1.9 m · ahead' },
      right: { status: 'clear', title: 'Clear', detail: '3.0 m+ open' },
    },
    boxes: [
      { label: 'OCR: "ROOM 204 LAB"', distance: '', tone: 'ocr', x: 27, y: 19, w: 46, h: 14 },
      { label: 'DOOR · 1.9m', distance: '1.9m', tone: 'near', x: 23, y: 12, w: 54, h: 74 },
    ],
  },
]

const CAPABILITY_ROWS = [
  {
    icon: Eye,
    name: 'Object Detection',
    tech: 'YOLOv8n · ONNX Runtime',
    detail: 'Identifies 80+ everyday object classes with calibrated bounding-box overlays and confidence bars.',
  },
  {
    icon: Compass,
    name: 'Spatial Direction & Range',
    tech: 'Left · Center · Right',
    detail: 'Converts box position and height into directional zones and approximate monocular distance in meters.',
  },
  {
    icon: Sparkles,
    name: 'Scene Description',
    tech: 'BLIP / LLaVA Fallback Chain',
    detail: 'Generates natural-language summaries with quality checks and offline detection-based template fallback.',
  },
  {
    icon: FileText,
    name: 'Text Recognition (OCR)',
    tech: 'EasyOCR + Post-Correction',
    detail: 'Reads signs, labels, doors, and printed text with digit/letter cleanup, confidence, and one-tap copy.',
  },
  {
    icon: AlertTriangle,
    name: 'Hazard Priority Alerts',
    tech: '<1.5 m Proximity · Approach',
    detail: 'Interrupts normal speech immediately when a person, bicycle, or vehicle enters close range.',
  },
  {
    icon: WifiOff,
    name: 'Local Offline-First Privacy',
    tech: 'FastAPI · No Cloud Account',
    detail: 'Core detection, OCR, alerts, and browser speech run on your machine. No camera video leaves your network.',
  },
]

const ROUTE_NODES = [
  { icon: Camera, title: 'Capture', note: 'Webcam or uploaded photo (≤ 960 px JPEG)' },
  { icon: Cpu, title: 'Parallel Inference', note: 'YOLOv8n + EasyOCR in thread pool; BLIP throttled' },
  { icon: Compass, title: 'Spatial & Safety', note: 'Left / Center / Right distance + hazard debounce' },
  { icon: Volume2, title: 'Priority Audio', note: 'Web Speech TTS with instant emergency interrupt' },
]

export default function Home() {
  const [sceneId, setSceneId] = React.useState<DemoScene['id']>('crosswalk')
  const [isSpeaking, setIsSpeaking] = React.useState(false)

  const scene = DEMO_SCENES.find((s) => s.id === sceneId) || DEMO_SCENES[0]

  const stopSpeech = React.useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
  }, [])

  const speakDemo = React.useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    synth.cancel()
    const utter = new SpeechSynthesisUtterance(scene.spoken)
    utter.rate = 1.05
    utter.onstart = () => setIsSpeaking(true)
    utter.onend = () => setIsSpeaking(false)
    utter.onerror = () => setIsSpeaking(false)
    synth.speak(utter)
  }, [scene.spoken])

  React.useEffect(() => {
    return () => stopSpeech()
  }, [stopSpeech])

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <Head>
        <title>Assistive AI Platform — Real-Time Vision &amp; Wayfinding Guidance</title>
      </Head>

      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <SiteHeader />

      <main id="main-content">
        {/* OPENING — Committed Daylight + Interactive Wayfinding Guidance Board */}
        <section className="border-b-2 border-border-strong bg-bg-primary">
          <div className="container-custom grid grid-cols-1 items-start gap-10 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
            {/* Left Statement Column */}
            <div className="lg:col-span-5 lg:pt-6">
              <h1 className="font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.03em] text-text-primary sm:text-5xl lg:text-[58px]">
                Clear spoken guidance for every step ahead.
              </h1>

              <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-text-secondary sm:text-lg">
                Point your camera forward to hear nearby obstacles, directional distance, printed
                text, and natural scene summaries — processed locally with zero cloud accounts.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/app" className="btn-primary min-h-[52px] px-6 text-base">
                  <span>Open Live Assistant</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link href="/docs" className="btn-secondary min-h-[52px] px-5 text-base">
                  Documentation
                </Link>
              </div>

              <div className="mt-10 border-t-2 border-border-default pt-5 text-sm text-text-secondary">
                <p className="flex items-center gap-2 font-bold text-text-primary">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" aria-hidden="true" />
                  Works with a live webcam or static photo upload
                </p>
                <p className="mt-2 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-cobalt" aria-hidden="true" />
                  WCAG 2.2 AA default · AAA High-Contrast mode (<kbd className="kbd-cap">H</kbd>)
                </p>
              </div>
            </div>

            {/* Right Interactive Wayfinding Guidance Board */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border-2 border-border-strong bg-bg-card shadow-plate-lg">
                {/* Cobalt signage board header with scene switcher */}
                <div className="cobalt-band flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <Compass className="h-5 w-5 text-signal" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide">
                      Interactive Guidance Board
                    </span>
                  </div>

                  <div
                    className="inline-flex rounded-lg bg-black/25 p-1"
                    role="tablist"
                    aria-label="Sample scenarios"
                  >
                    {DEMO_SCENES.map((item) => {
                      const active = item.id === scene.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            stopSpeech()
                            setSceneId(item.id)
                          }}
                          className={cn(
                            'rounded-md px-3 py-1.5 text-xs font-bold transition',
                            active
                              ? 'bg-signal text-signal-ink'
                              : 'text-white/85 hover:bg-white/10 hover:text-white'
                          )}
                        >
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Spatial Schematic Plate (honest labeled interactive sample) */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b-2 border-border-strong bg-[#EAECE6]">
                  {/* Architectural perspective guides */}
                  <svg
                    className="h-full w-full"
                    viewBox="0 0 800 450"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    {/* Subtle ground / horizon bands */}
                    <rect x="0" y="0" width="800" height="250" fill="#E3E7EE" />
                    <rect x="0" y="250" width="800" height="200" fill="#D5D9D1" />
                    {/* Left/Center/Right zone dividers */}
                    <line x1="266" y1="0" x2="266" y2="450" stroke="#9AA3B2" strokeWidth="1.5" strokeDasharray="6 6" />
                    <line x1="533" y1="0" x2="533" y2="450" stroke="#9AA3B2" strokeWidth="1.5" strokeDasharray="6 6" />
                    {/* Floor corridor lines */}
                    <line x1="0" y1="450" x2="290" y2="250" stroke="#B4BCC9" strokeWidth="1.5" />
                    <line x1="800" y1="450" x2="510" y2="250" stroke="#B4BCC9" strokeWidth="1.5" />
                  </svg>

                  {/* Scene label stamp */}
                  <div className="absolute left-3 top-3 rounded-md border border-border-strong bg-bg-card px-2.5 py-1 font-mono text-[11px] font-semibold text-text-primary">
                    SAMPLE · {scene.source} · {scene.latencyMs} ms
                  </div>

                  {/* Bounding boxes */}
                  {scene.boxes.map((box) => {
                    const toneClasses =
                      box.tone === 'alert'
                        ? 'border-status-danger bg-status-danger-bg/50'
                        : box.tone === 'near'
                          ? 'border-status-warning bg-status-warning-bg/50'
                          : box.tone === 'ocr'
                            ? 'border-dashed border-cobalt bg-signal-soft/75'
                            : 'border-status-success bg-status-success-bg/45'

                    const tagClasses =
                      box.tone === 'alert'
                        ? 'bg-status-danger text-white'
                        : box.tone === 'near'
                          ? 'bg-signal text-signal-ink border border-[#111316]'
                          : box.tone === 'ocr'
                            ? 'bg-cobalt text-white'
                            : 'bg-status-success text-white'

                    return (
                      <div
                        key={box.label}
                        className={cn(
                          'absolute rounded-md border-[2.5px] transition-all duration-300',
                          toneClasses
                        )}
                        style={{
                          left: `${box.x}%`,
                          top: `${box.y}%`,
                          width: `${box.w}%`,
                          height: `${box.h}%`,
                        }}
                      >
                        <span
                          className={cn(
                            'absolute -top-6 left-0 whitespace-nowrap rounded px-2 py-0.5 font-mono text-[10px] font-semibold tracking-tight',
                            tagClasses
                          )}
                        >
                          {box.label}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* 3-Zone Transit Guidance Strip */}
                <div className="grid grid-cols-3 divide-x-2 divide-border-subtle border-b-2 border-border-subtle bg-bg-tertiary">
                  {(
                    [
                      { key: 'left', icon: ArrowLeft, heading: 'LEFT' },
                      { key: 'center', icon: ArrowUp, heading: 'AHEAD' },
                      { key: 'right', icon: ArrowRight, heading: 'RIGHT' },
                    ] as const
                  ).map(({ key, icon: Icon, heading }) => {
                    const zone = scene.zones[key]
                    return (
                      <div
                        key={key}
                        className={cn(
                          'p-3.5 sm:p-4',
                          zone.status === 'alert' && 'bg-status-danger-bg',
                          zone.status === 'near' && 'bg-status-warning-bg/70',
                          zone.status === 'clear' && 'bg-status-success-bg/55'
                        )}
                      >
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-text-secondary">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{heading}</span>
                        </div>
                        <p
                          className={cn(
                            'mt-1.5 font-display text-sm font-extrabold sm:text-base',
                            zone.status === 'alert' && 'text-status-danger',
                            zone.status === 'near' && 'text-status-warning',
                            zone.status === 'clear' && 'text-status-success'
                          )}
                        >
                          {zone.title}
                        </p>
                        <p className="font-mono text-[11px] text-text-secondary">{zone.detail}</p>
                      </div>
                    )
                  })}
                </div>

                {/* Live Spoken Readout Bar */}
                <div className="flex flex-col justify-between gap-3 bg-bg-card p-4 sm:flex-row sm:items-center sm:px-5">
                  <p className="text-sm leading-snug text-text-primary sm:text-[15px]">
                    <span className="font-bold text-cobalt">Spoken output: </span>
                    {scene.spoken}
                  </p>
                  <button
                    type="button"
                    onClick={isSpeaking ? stopSpeech : speakDemo}
                    className={cn(
                      'shrink-0',
                      isSpeaking ? 'btn-danger min-h-[42px]' : 'btn-primary min-h-[42px]'
                    )}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        Speak Scene
                      </>
                    )}
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-text-muted">
                Synthetic preview demonstrating layout and browser TTS. Open{' '}
                <Link href="/app" className="font-bold text-cobalt underline underline-offset-2">
                  Live App
                </Link>{' '}
                to run real FastAPI inference on your webcam or photo.
              </p>
            </div>
          </div>
        </section>

        {/* ROUTE MAP PIPELINE — Signature Transit Connector */}
        <section className="border-b border-border-default bg-bg-secondary py-16">
          <div className="container-custom">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
              How every frame becomes spoken guidance
            </h2>

            <div className="relative mt-10 grid grid-cols-1 gap-6 md:grid-cols-4 md:gap-4">
              {/* Continuous transit rail behind station nodes on desktop */}
              <div
                className="pointer-events-none absolute left-8 right-8 top-6 hidden h-1 bg-cobalt md:block"
                aria-hidden="true"
              />

              {ROUTE_NODES.map(({ icon: Icon, title, note }) => (
                <div key={title} className="relative flex flex-col">
                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-cobalt bg-signal text-signal-ink">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-text-primary">{title}</h3>
                  <p className="mt-1.5 max-w-[26ch] text-sm leading-relaxed text-text-secondary">
                    {note}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SPECIFICATION LEDGER — Clean Architectural Rows (no card grid soup) */}
        <section className="border-b border-border-default bg-bg-primary py-16 lg:py-20">
          <div className="container-custom">
            <div className="flex flex-col justify-between gap-4 border-b-2 border-border-strong pb-6 sm:flex-row sm:items-end">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
                Built-in capabilities
              </h2>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-cobalt underline-offset-4 hover:underline"
              >
                Read full architecture
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="divide-y divide-border-default">
              {CAPABILITY_ROWS.map(({ icon: Icon, name, tech, detail }) => (
                <div
                  key={name}
                  className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-center md:gap-6"
                >
                  <div className="flex items-center gap-3.5 md:col-span-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-cobalt/25 bg-cobalt-soft text-cobalt">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-base font-bold text-text-primary">{name}</h3>
                  </div>
                  <div className="font-mono text-xs font-semibold text-cobalt md:col-span-3">
                    {tech}
                  </div>
                  <p className="text-sm leading-relaxed text-text-secondary md:col-span-5">
                    {detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* COMMITTED COBALT BAND — Accessibility & Tactile Keyboard Shortcuts */}
        <section className="cobalt-band border-b-4 border-signal py-16 lg:py-20">
          <div className="container-custom grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Engineered for screen readers, keyboards, and low vision.
              </h2>
              <p className="mt-4 max-w-[52ch] text-base leading-relaxed opacity-90">
                Set in Braille Institute&apos;s Atkinson Hyperlegible typeface so look-alike glyphs
                (I, l, 1, O, 0) stay distinct. Toggle High-Contrast mode anytime for pure black,
                white, and safety-yellow AAA surfaces.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm font-medium">
                <li className="flex items-center gap-2.5">
                  <Contrast className="h-4 w-4 text-signal" aria-hidden="true" />
                  High-contrast AAA mode persisted across sessions
                </li>
                <li className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 text-signal" aria-hidden="true" />
                  Assertive ARIA alerts for close-range hazards
                </li>
                <li className="flex items-center gap-2.5">
                  <Keyboard className="h-4 w-4 text-signal" aria-hidden="true" />
                  Every action mapped to a single key inside /app
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { key: 'D', action: 'Describe scene' },
                  { key: 'O', action: 'Announce objects' },
                  { key: 'R', action: 'Read OCR text' },
                  { key: 'Space', action: 'Pause / resume' },
                  { key: 'M', action: 'Mute audio' },
                  { key: 'H', action: 'High contrast' },
                ].map((s) => (
                  <div
                    key={s.key}
                    className="rounded-xl border-2 border-white/25 bg-black/20 p-4"
                  >
                    <span className="inline-flex rounded border border-[#111316] bg-signal px-2.5 py-1 font-mono text-sm font-bold text-signal-ink">
                      {s.key}
                    </span>
                    <p className="mt-3 text-sm font-bold">{s.action}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CLOSE */}
        <section className="bg-bg-primary py-16">
          <div className="container-custom flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">
                Ready to launch the live assistant?
              </h2>
              <p className="mt-1.5 text-sm text-text-secondary">
                Connect your webcam or upload a photo — runs directly against your local FastAPI server.
              </p>
            </div>
            <Link href="/app" className="btn-primary min-h-[52px] shrink-0 px-7 text-base">
              <span>Launch Live App</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
