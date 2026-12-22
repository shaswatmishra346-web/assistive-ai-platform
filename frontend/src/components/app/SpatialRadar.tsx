'use client'

import * as React from 'react'
import { ArrowLeft, ArrowRight, ArrowUp, Compass } from 'lucide-react'
import { cn, formatDistance } from '@/lib/utils'
import type { Detection } from '@/lib/types'

interface SpatialRadarProps {
  detections: Detection[]
  className?: string
}

export function SpatialRadar({ detections, className }: SpatialRadarProps) {
  const zones = [
    { key: 'left' as const, label: 'LEFT', icon: ArrowLeft },
    { key: 'center' as const, label: 'AHEAD', icon: ArrowUp },
    { key: 'right' as const, label: 'RIGHT', icon: ArrowRight },
  ]

  const closestByZone = React.useMemo(() => {
    const map: Record<'left' | 'center' | 'right', Detection[]> = {
      left: [],
      center: [],
      right: [],
    }
    for (const d of detections) map[d.direction].push(d)
    for (const k of ['left', 'center', 'right'] as const) {
      map[k].sort((a, b) => a.distance - b.distance)
    }
    return map
  }, [detections])

  return (
    <div
      className={cn('sign-plate overflow-hidden', className)}
      role="region"
      aria-label="Spatial proximity strip"
    >
      <div className="flex items-center justify-between border-b border-border-subtle bg-bg-secondary px-3.5 py-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-cobalt" aria-hidden="true" />
          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-text-primary">
            Spatial Guidance
          </span>
        </div>
        <span className="font-mono text-[10px] font-semibold text-text-muted">
          &lt;1.5m alert · &lt;3m near
        </span>
      </div>

      <div className="grid grid-cols-3 divide-x-2 divide-border-subtle">
        {zones.map(({ key, label, icon: Icon }) => {
          const items = closestByZone[key]
          const nearest = items[0]
          const tone = !nearest
            ? 'empty'
            : nearest.distance < 1.5
              ? 'danger'
              : nearest.distance < 3
                ? 'warning'
                : 'safe'

          return (
            <div
              key={key}
              className={cn(
                'flex min-h-[76px] flex-col justify-between p-3 transition-colors',
                tone === 'empty' && 'bg-bg-card',
                tone === 'safe' && 'bg-status-success-bg',
                tone === 'warning' && 'bg-status-warning-bg',
                tone === 'danger' && 'bg-status-danger-bg'
              )}
            >
              <div className="flex items-center gap-1 font-mono text-[10px] font-bold text-text-secondary">
                <Icon className="h-3 w-3" aria-hidden="true" />
                <span>{label}</span>
              </div>

              {nearest ? (
                <div className="mt-1">
                  <p className="truncate font-display text-sm font-extrabold capitalize text-text-primary">
                    {nearest.label}
                  </p>
                  <p
                    className={cn(
                      'font-mono text-xs font-semibold tabular-nums',
                      tone === 'safe' && 'text-status-success',
                      tone === 'warning' && 'text-status-warning',
                      tone === 'danger' && 'text-status-danger'
                    )}
                  >
                    {formatDistance(nearest.distance)}
                    {items.length > 1 && (
                      <span className="text-text-muted"> +{items.length - 1}</span>
                    )}
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-xs font-bold text-text-muted">Clear</p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
