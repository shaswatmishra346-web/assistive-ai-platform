'use client'

import { AlertTriangle, ArrowLeft, ArrowRight, ArrowUp, Volume2 } from 'lucide-react'
import { cn, formatDistance } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'
import type { Detection } from '@/lib/types'

export type { Detection }

export interface DetectionCardProps {
  detection: Detection
  index: number
  // eslint-disable-next-line no-unused-vars
  onSpeak?: (_text: string) => void
  isEmergency?: boolean
  className?: string
}

export function DetectionCard({
  detection,
  onSpeak,
  isEmergency = false,
  className,
}: DetectionCardProps) {
  const formattedDistance = formatDistance(detection.distance)
  const confidencePct = Math.round(detection.confidence * 100)
  const variant =
    detection.distance < 1.5 ? 'danger' : detection.distance < 3 ? 'warning' : 'success'

  const DirectionIcon =
    detection.direction === 'left'
      ? ArrowLeft
      : detection.direction === 'right'
        ? ArrowRight
        : ArrowUp

  return (
    <article
      className={cn(
        'flex items-center gap-3 rounded-xl border-2 p-3 transition-colors',
        isEmergency
          ? 'border-status-danger bg-status-danger-bg'
          : 'border-border-subtle bg-bg-tertiary hover:border-border-default',
        className
      )}
    >
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-bold',
          isEmergency
            ? 'bg-status-danger text-white'
            : variant === 'warning'
              ? 'bg-signal text-signal-ink border border-[#111316]/30'
              : 'bg-cobalt text-cobalt-ink'
        )}
        aria-hidden="true"
      >
        {isEmergency ? (
          <AlertTriangle className="h-4 w-4" />
        ) : (
          <DirectionIcon className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="truncate font-display text-sm font-bold capitalize text-text-primary">
            {detection.label}
          </h4>
          <Badge variant={variant} size="sm">
            {formattedDistance}
          </Badge>
          <span className="font-mono text-[11px] font-semibold uppercase text-text-muted">
            {detection.direction}
          </span>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg-secondary">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-300',
                variant === 'danger' && 'bg-status-danger',
                variant === 'warning' && 'bg-status-warning',
                variant === 'success' && 'bg-status-success'
              )}
              style={{ width: `${Math.max(4, Math.min(100, confidencePct))}%` }}
            />
          </div>
          <span className="font-mono text-[11px] font-semibold tabular-nums text-text-secondary">
            {confidencePct}%
          </span>
        </div>
      </div>

      {onSpeak && (
        <button
          type="button"
          onClick={() => onSpeak(`${detection.label} at ${formattedDistance}, ${detection.direction}`)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border-default bg-bg-card text-text-primary transition hover:border-cobalt hover:bg-cobalt-soft hover:text-cobalt"
          aria-label={`Announce ${detection.label} at ${formattedDistance} ${detection.direction}`}
          title="Speak object"
        >
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </article>
  )
}
