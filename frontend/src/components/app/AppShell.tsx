'use client'

import * as React from 'react'
import {
  AlertTriangle,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Mic,
  ScanEye,
  SlidersHorizontal,
  Sparkles,
  Square,
  WifiOff,
  X,
} from 'lucide-react'
import { CameraView, type CameraViewRef } from './CameraView'
import { DetectionList } from './DetectionList'
import { SceneDescriptionPanel } from './SceneDescriptionPanel'
import { OCRPanel } from './OCRPanel'
import { SpatialRadar } from './SpatialRadar'
import { StatsBar } from './StatsBar'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import { Slider } from '@/components/ui/Slider'
import { cn } from '@/lib/utils'
import type { SpeechLang } from '@/lib/speechLocale'
import type { Detection, EmergencyAlert, OCRResult } from '@/lib/types'

export interface AppShellProps {
  isConnected: boolean
  isPaused: boolean
  detections: Detection[]
  ocrResults: OCRResult[]
  sceneDescription: string
  isLoading: boolean
  isSpeaking: boolean
  isMuted: boolean
  fps: number
  latency: number
  frameWidth: number
  frameHeight: number
  error?: string
  // eslint-disable-next-line no-unused-vars
  onSpeak: (_text: string) => void
  onStopSpeaking: () => void
  onDescribeScene: () => void
  onAnnounceObjects: () => void
  onReadText: () => void
  onTogglePause: () => void
  onToggleMute: () => void
  onToggleVoice: () => void
  onToggleAutoDescribe: () => void
  onToggleHighContrast: () => void
  onToggleHaptics: () => void
  // eslint-disable-next-line no-unused-vars
  onSpeechRateChange: (_rate: number) => void
  // eslint-disable-next-line no-unused-vars
  onSpeechVolumeChange: (_volume: number) => void
  // eslint-disable-next-line no-unused-vars
  onSpeechLangChange: (_lang: SpeechLang) => void
  // eslint-disable-next-line no-unused-vars
  onAnalyzeImage: (_base64: string, _previewUrl: string) => void
  autoDescribe: boolean
  highContrast: boolean
  hapticsEnabled: boolean
  hapticsSupported: boolean
  isVoiceListening: boolean
  voiceSupported: boolean
  voiceLastCommand: string
  voiceError?: string
  suppressedUpdates: number
  speechLang: SpeechLang
  speechRate: number
  speechVolume: number
  offlineMode: boolean
  vlmSource: string
  vlmFallback: boolean
  emergencyAlerts: EmergencyAlert[]
  onDismissAlerts: () => void
  cameraRef: React.RefObject<CameraViewRef>
}

type ConsoleTab = 'all' | 'objects' | 'text'

const SHORTCUTS = [
  { key: 'D', desc: 'Generate & describe current scene' },
  { key: 'O', desc: 'Announce detected objects & distances' },
  { key: 'R', desc: 'Read all recognized OCR text' },
  { key: 'Space', desc: 'Pause / resume live camera stream' },
  { key: 'M', desc: 'Mute / unmute speech output' },
  { key: 'V', desc: 'Toggle hands-free voice commands' },
  { key: 'H', desc: 'Toggle AAA high-contrast mode' },
  { key: 'Esc', desc: 'Stop speaking or close dialog' },
]

export function AppShell({
  isConnected,
  isPaused,
  detections,
  ocrResults,
  sceneDescription,
  isLoading,
  isSpeaking,
  isMuted,
  fps,
  latency,
  frameWidth,
  frameHeight,
  error,
  onSpeak,
  onStopSpeaking,
  onDescribeScene,
  onAnnounceObjects,
  onReadText,
  onTogglePause,
  onToggleMute,
  onToggleVoice,
  onToggleAutoDescribe,
  onToggleHighContrast,
  onToggleHaptics,
  onSpeechRateChange,
  onSpeechVolumeChange,
  onSpeechLangChange,
  onAnalyzeImage,
  autoDescribe,
  highContrast,
  hapticsEnabled,
  hapticsSupported,
  isVoiceListening,
  voiceSupported,
  voiceLastCommand,
  voiceError,
  suppressedUpdates,
  speechLang,
  speechRate,
  speechVolume,
  offlineMode,
  vlmSource,
  vlmFallback,
  emergencyAlerts,
  onDismissAlerts,
  cameraRef,
}: AppShellProps) {
  const [activeTab, setActiveTab] = React.useState<ConsoleTab>('all')
  const [showOverlay, setShowOverlay] = React.useState(true)
  const [showSpeechSettings, setShowSpeechSettings] = React.useState(false)
  const [showShortcuts, setShowShortcuts] = React.useState(false)

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.key === '?') {
        e.preventDefault()
        setShowShortcuts((v) => !v)
      } else if (e.key === 'Escape' && showShortcuts) {
        setShowShortcuts(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showShortcuts])

  const closeObjects = detections.filter((d) => d.distance < 1.5)
  const activeBannerText =
    emergencyAlerts.length > 0
      ? emergencyAlerts.map((a) => a.message).join(' · ')
      : closeObjects.length > 0
        ? `Close obstacle: ${closeObjects
            .slice(0, 2)
            .map((d) => `${d.label} at ${d.distance.toFixed(1)}m ${d.direction}`)
            .join(', ')}`
        : null

  return (
    <div
      className={cn(
        'flex min-h-screen flex-col bg-bg-primary text-text-primary lg:h-screen lg:overflow-hidden',
        highContrast && 'high-contrast'
      )}
    >
      <a href="#console-panel" className="skip-link">
        Skip to analysis console
      </a>

      <StatsBar
        isConnected={isConnected}
        isPaused={isPaused}
        offlineMode={offlineMode}
        fps={fps}
        latency={latency}
        detectionCount={detections.length}
        ocrCount={ocrResults.length}
        isMuted={isMuted}
        isVoiceListening={isVoiceListening}
        voiceSupported={voiceSupported}
        highContrast={highContrast}
        error={offlineMode ? undefined : error}
        onTogglePause={onTogglePause}
        onToggleMute={onToggleMute}
        onToggleVoice={onToggleVoice}
        onToggleHighContrast={onToggleHighContrast}
        onOpenShortcuts={() => setShowShortcuts(true)}
      />

      {/* Emergency Hazard Banner */}
      {activeBannerText && (
        <div
          className="flex items-center justify-between gap-3 border-b-2 border-[#111316] bg-status-danger px-4 py-2.5 text-sm font-bold text-white"
          role="alert"
          aria-live="assertive"
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-signal" aria-hidden="true" />
            <span className="truncate">{activeBannerText}</span>
          </div>
          {emergencyAlerts.length > 0 && (
            <button
              type="button"
              onClick={onDismissAlerts}
              className="rounded p-1 hover:bg-white/20"
              aria-label="Dismiss emergency alert"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Offline / Degraded Banner */}
      {offlineMode && !activeBannerText && (
        <div
          className="flex items-center gap-2 border-b-2 border-border-strong bg-status-warning-bg px-4 py-2 text-xs font-bold text-status-warning"
          role="status"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {error || 'Backend disconnected — start FastAPI on port 8000, or upload a photo.'}
          </span>
        </div>
      )}

      {/* Split Operate Workspace */}
      <main className="flex flex-1 flex-col gap-4 p-4 lg:min-h-0 lg:flex-row lg:overflow-hidden lg:p-5">
        {/* LEFT: Camera Viewport */}
        <section
          className="flex flex-col gap-2.5 lg:w-[57%] lg:min-h-0"
          aria-label="Camera workspace"
        >
          <CameraView
            ref={cameraRef}
            detections={detections}
            ocrResults={ocrResults}
            frameWidth={frameWidth}
            frameHeight={frameHeight}
            showOverlay={showOverlay}
            isPaused={isPaused}
            onAnalyzeImage={onAnalyzeImage}
            className="min-h-[300px] flex-1 sm:min-h-[380px] lg:min-h-0"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span className="font-mono text-xs font-semibold text-text-secondary">
              {frameWidth > 0 && frameHeight > 0 ? `${frameWidth}×${frameHeight}` : 'STANDBY'} ·
              Live Overlay
            </span>

            <button
              type="button"
              onClick={() => setShowOverlay((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-border-default bg-bg-card px-3 py-1.5 text-xs font-bold text-text-primary transition hover:border-cobalt"
              aria-pressed={showOverlay}
            >
              {showOverlay ? (
                <Eye className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-text-muted" aria-hidden="true" />
              )}
              {showOverlay ? 'Boxes On' : 'Boxes Off'}
            </button>
          </div>
        </section>

        {/* RIGHT: Wayfinding Intelligence Console */}
        <aside
          id="console-panel"
          className="flex flex-col overflow-hidden rounded-2xl border-2 border-border-strong bg-bg-secondary lg:w-[43%] lg:min-h-0"
          aria-label="AI analysis console"
        >
          {/* Console Tab Bar */}
          <div className="flex items-center justify-between border-b-2 border-border-subtle bg-bg-card px-3.5 py-2.5">
            <div className="inline-flex items-center gap-1 rounded-lg bg-bg-secondary p-1" role="tablist">
              {(
                [
                  { id: 'all', label: 'Overview', icon: Layers },
                  { id: 'objects', label: `Objects (${detections.length})`, icon: ScanEye },
                  { id: 'text', label: `Text (${ocrResults.length})`, icon: FileText },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition',
                    activeTab === id
                      ? 'bg-cobalt text-cobalt-ink'
                      : 'text-text-secondary hover:bg-bg-card hover:text-text-primary'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowSpeechSettings((v) => !v)}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 transition',
                showSpeechSettings
                  ? 'border-[#111316] bg-signal text-signal-ink'
                  : 'border-border-default bg-bg-card text-text-primary hover:border-cobalt'
              )}
              aria-label="Toggle speech settings"
              aria-expanded={showSpeechSettings}
              title="Audio & speech settings"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Live Voice Commands Feedback Strip */}
          {(isVoiceListening || voiceError) && (
            <div
              className={cn(
                'flex items-center justify-between gap-2 border-b-2 px-4 py-2 text-xs font-bold',
                voiceError
                  ? 'border-status-danger bg-status-danger-bg text-status-danger'
                  : 'border-[#111316] bg-signal-soft text-signal-ink'
              )}
              role="status"
              aria-live="polite"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Mic className={cn('h-3.5 w-3.5 shrink-0', isVoiceListening && 'animate-signal-pulse')} aria-hidden="true" />
                <span className="truncate">
                  {voiceError
                    ? voiceError
                    : voiceLastCommand
                      ? `Command: ${voiceLastCommand} — listening…`
                      : 'Listening — say "Describe", "Objects", "Read", "Pause", or "Stop"'}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] opacity-75">V</span>
            </div>
          )}

          {showSpeechSettings && (
            <div className="space-y-3 border-b-2 border-border-subtle bg-bg-tertiary px-4 py-3.5">
              <Switch
                checked={autoDescribe}
                onCheckedChange={onToggleAutoDescribe}
                label="Auto-describe new scenes"
                description="Automatically speak when the scene description updates"
              />
              <Switch
                checked={hapticsEnabled}
                onCheckedChange={onToggleHaptics}
                disabled={!hapticsSupported}
                label="Haptic proximity alerts"
                description={
                  hapticsSupported
                    ? 'Vibrate faster as hazards move under 1.5 m (for noisy streets)'
                    : 'Supported on Android / mobile browsers with vibration hardware'
                }
              />
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <span className="block text-xs font-bold text-text-primary">
                    Speech &amp; Voice Language
                  </span>
                  <span className="block text-[11px] text-text-secondary">
                    Applies to announcements &amp; voice commands
                  </span>
                </div>
                <div
                  className="inline-flex rounded-lg border border-border-default bg-bg-secondary p-0.5"
                  role="group"
                  aria-label="Speech language"
                >
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'hi', label: 'हिंदी' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSpeechLangChange(item.id)}
                      aria-pressed={speechLang === item.id}
                      className={cn(
                        'rounded-md px-3 py-1 text-xs font-bold transition',
                        speechLang === item.id
                          ? 'bg-cobalt text-cobalt-ink'
                          : 'text-text-secondary hover:text-text-primary'
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <Slider
                  label="Speech Rate"
                  value={[speechRate]}
                  valueLabel={`${speechRate.toFixed(1)}×`}
                  showValue
                  min={0.7}
                  max={1.8}
                  step={0.1}
                  onValueChange={([v]) => onSpeechRateChange(v)}
                />
                <Slider
                  label="Volume"
                  value={[speechVolume]}
                  valueLabel={`${Math.round(speechVolume * 100)}%`}
                  showValue
                  min={0.1}
                  max={1.0}
                  step={0.1}
                  onValueChange={([v]) => onSpeechVolumeChange(v)}
                />
              </div>
              <p className="rounded-lg border border-border-default bg-bg-card px-3 py-1.5 font-mono text-[11px] text-text-secondary">
                Anti-spam filter: <strong className="text-cobalt">{suppressedUpdates}</strong> duplicate{' '}
                {suppressedUpdates === 1 ? 'caption' : 'captions'} suppressed
              </p>
            </div>
          )}

          <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5 sm:p-4">
            {activeTab === 'all' && (
              <>
                <SpatialRadar detections={detections} />
                <SceneDescriptionPanel
                  description={sceneDescription}
                  vlmSource={vlmSource}
                  vlmFallback={vlmFallback}
                  isLoading={isLoading}
                  isSpeaking={isSpeaking}
                  onSpeak={onSpeak}
                  onDescribe={onDescribeScene}
                />
                <DetectionList
                  detections={detections}
                  onSpeak={onSpeak}
                  onAnnounceAll={onAnnounceObjects}
                  isLoading={isLoading}
                  maxVisible={5}
                />
                <OCRPanel
                  results={ocrResults}
                  onSpeak={onSpeak}
                  isLoading={isLoading}
                  maxVisible={4}
                />
              </>
            )}

            {activeTab === 'objects' && (
              <>
                <SpatialRadar detections={detections} />
                <DetectionList
                  detections={detections}
                  onSpeak={onSpeak}
                  onAnnounceAll={onAnnounceObjects}
                  isLoading={isLoading}
                  maxVisible={24}
                />
              </>
            )}

            {activeTab === 'text' && (
              <OCRPanel
                results={ocrResults}
                onSpeak={onSpeak}
                isLoading={isLoading}
                maxVisible={24}
              />
            )}
          </div>

          {/* Docked Primary Tactile Action Bar */}
          <div className="border-t-2 border-border-strong bg-bg-card p-3.5">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="primary"
                size="md"
                onClick={onDescribeScene}
                disabled={isLoading}
                className="w-full"
              >
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Describe</span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={onAnnounceObjects}
                disabled={detections.length === 0}
                className="w-full"
              >
                <ScanEye className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Objects</span>
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={onReadText}
                disabled={ocrResults.length === 0}
                className="w-full"
              >
                <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Read</span>
              </Button>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                <kbd className="kbd-cap">D</kbd>
                <kbd className="kbd-cap">O</kbd>
                <kbd className="kbd-cap">R</kbd>
                <kbd className="kbd-cap">Space</kbd>
                <kbd className="kbd-cap">H</kbd>
              </div>
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="btn-danger min-h-[34px] px-3 py-1 text-xs"
                >
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Stop Audio
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleAutoDescribe}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-bold transition',
                    autoDescribe
                      ? 'border-[#111316] bg-signal text-signal-ink'
                      : 'border-border-default bg-bg-secondary text-text-secondary hover:text-text-primary'
                  )}
                >
                  Auto-Describe: {autoDescribe ? 'On' : 'Off'}
                </button>
              )}
            </div>
          </div>
        </aside>
      </main>

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border-2 border-border-strong bg-bg-card p-6 shadow-plate-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="shortcuts-title"
                className="font-display text-lg font-extrabold text-text-primary"
              >
                Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-secondary hover:text-text-primary"
                aria-label="Close keyboard shortcuts"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <ul className="divide-y divide-border-subtle">
              {SHORTCUTS.map((s) => (
                <li key={s.key} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="text-text-secondary">{s.desc}</span>
                  <kbd className="kbd-cap ml-3 shrink-0 px-2 py-1">{s.key}</kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
