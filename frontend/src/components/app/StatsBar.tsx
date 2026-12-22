'use client'

import Link from 'next/link'
import { Contrast, Keyboard, Mic, MicOff, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { cn } from '@/lib/utils'

export interface StatsBarProps {
  isConnected: boolean
  isPaused?: boolean
  offlineMode?: boolean
  fps: number
  latency: number
  detectionCount: number
  ocrCount: number
  isMuted?: boolean
  isVoiceListening?: boolean
  voiceSupported?: boolean
  highContrast?: boolean
  error?: string
  onTogglePause?: () => void
  onToggleMute?: () => void
  onToggleVoice?: () => void
  onToggleHighContrast?: () => void
  onOpenShortcuts?: () => void
  className?: string
}

export function StatsBar({
  isConnected,
  isPaused = false,
  offlineMode = false,
  fps,
  latency,
  detectionCount,
  ocrCount,
  isMuted = false,
  isVoiceListening = false,
  voiceSupported = false,
  highContrast = false,
  error,
  onTogglePause,
  onToggleMute,
  onToggleVoice,
  onToggleHighContrast,
  onOpenShortcuts,
  className,
}: StatsBarProps) {
  const statusLabel = !isConnected
    ? 'Disconnected'
    : offlineMode
      ? 'Degraded'
      : isPaused
        ? 'Paused'
        : 'Live'

  const statusTone = !isConnected
    ? 'bg-status-danger text-white'
    : offlineMode
      ? 'bg-signal text-signal-ink'
      : isPaused
        ? 'bg-white/20 text-white'
        : 'bg-[#16A34A] text-white'

  return (
    <header className={cn('sticky top-0 z-30', className)}>
      <div className="cobalt-band">
        <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 px-4 py-2 lg:px-5">
          {/* Left: Brand & Status */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-lg pr-1 text-cobalt-ink transition hover:opacity-90"
              aria-label="Back to Assistive AI home"
            >
              <BrandMark size={30} />
              <span className="hidden font-display text-base font-extrabold tracking-tight sm:inline">
                Assistive AI
              </span>
            </Link>

            <span className="h-5 w-px bg-white/25" aria-hidden="true" />

            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold',
                statusTone
              )}
              role="status"
              aria-live="polite"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full bg-current',
                  isConnected && !isPaused && !offlineMode && 'animate-signal-pulse'
                )}
                aria-hidden="true"
              />
              {statusLabel}
            </span>

            {error && (
              <span
                className="hidden max-w-[260px] truncate rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium text-cobalt-ink xl:inline-block"
                role="status"
                title={error}
              >
                {error}
              </span>
            )}
          </div>

          {/* Center: Telemetry Strip */}
          <div
            className="hidden items-center gap-4 rounded-lg bg-black/20 px-4 py-1.5 font-mono text-xs text-cobalt-ink md:flex"
            aria-label="Performance metrics"
          >
            <div className="flex items-baseline gap-1">
              <span className="font-semibold tabular-nums">{fps.toFixed(1)}</span>
              <span className="text-[10px] opacity-80">FPS</span>
            </div>
            <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className="font-semibold tabular-nums">{Math.round(latency)}</span>
              <span className="text-[10px] opacity-80">ms</span>
            </div>
            <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className="font-semibold tabular-nums">{detectionCount}</span>
              <span className="text-[10px] opacity-80">OBJ</span>
            </div>
            <span className="h-3.5 w-px bg-white/25" aria-hidden="true" />
            <div className="flex items-baseline gap-1">
              <span className="font-semibold tabular-nums">{ocrCount}</span>
              <span className="text-[10px] opacity-80">TXT</span>
            </div>
          </div>

          {/* Right: Controls */}
          <div className="flex items-center gap-1.5">
            {onTogglePause && (
              <button
                type="button"
                onClick={onTogglePause}
                className={cn(
                  'inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition',
                  isPaused
                    ? 'border-[#111316] bg-signal text-signal-ink'
                    : 'border-white/30 bg-white/10 text-cobalt-ink hover:bg-white/20'
                )}
                aria-label={isPaused ? 'Resume live analysis' : 'Pause live analysis'}
                title={isPaused ? 'Resume (Space)' : 'Pause (Space)'}
              >
                {isPaused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            )}

            {onToggleVoice && voiceSupported && (
              <button
                type="button"
                onClick={onToggleVoice}
                className={cn(
                  'inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition',
                  isVoiceListening
                    ? 'border-[#111316] bg-signal text-signal-ink'
                    : 'border-white/30 bg-white/10 text-cobalt-ink hover:bg-white/20'
                )}
                aria-label={isVoiceListening ? 'Stop voice commands' : 'Start voice commands'}
                aria-pressed={isVoiceListening}
                title={isVoiceListening ? 'Voice Commands On (V)' : 'Voice Commands (V)'}
              >
                {isVoiceListening ? (
                  <Mic className="h-3.5 w-3.5 animate-signal-pulse" aria-hidden="true" />
                ) : (
                  <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{isVoiceListening ? 'Listening' : 'Voice'}</span>
              </button>
            )}

            {onToggleMute && (
              <button
                type="button"
                onClick={onToggleMute}
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-lg border transition',
                  isMuted
                    ? 'border-white bg-status-danger text-white'
                    : 'border-white/30 bg-white/10 text-cobalt-ink hover:bg-white/20'
                )}
                aria-label={isMuted ? 'Unmute speech output' : 'Mute speech output'}
                aria-pressed={isMuted}
                title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            )}

            {onToggleHighContrast && (
              <button
                type="button"
                onClick={onToggleHighContrast}
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-lg border transition',
                  highContrast
                    ? 'border-[#111316] bg-signal text-signal-ink'
                    : 'border-white/30 bg-white/10 text-cobalt-ink hover:bg-white/20'
                )}
                aria-label={highContrast ? 'Disable high contrast mode' : 'Enable high contrast mode'}
                aria-pressed={highContrast}
                title="High Contrast (H)"
              >
                <Contrast className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {onOpenShortcuts && (
              <button
                type="button"
                onClick={onOpenShortcuts}
                className="hidden h-10 w-10 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-cobalt-ink transition hover:bg-white/20 sm:inline-flex"
                aria-label="Open keyboard shortcuts"
                title="Keyboard shortcuts (?)"
              >
                <Keyboard className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="signal-strip" aria-hidden="true" />
    </header>
  )
}
