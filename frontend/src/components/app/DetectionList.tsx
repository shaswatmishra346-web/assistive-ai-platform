'use client'

import * as React from 'react'
import { ScanEye, Volume2 } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { DetectionCard, type Detection } from './DetectionCard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'

export interface DetectionListProps {
  detections: Detection[]
  // eslint-disable-next-line no-unused-vars
  onSpeak?: (_text: string) => void
  onAnnounceAll?: () => void
  maxVisible?: number
  className?: string
  isLoading?: boolean
}

export function DetectionList({
  detections,
  onSpeak,
  onAnnounceAll,
  maxVisible = 12,
  className,
  isLoading = false,
}: DetectionListProps) {
  const sortedDetections = React.useMemo(
    () => [...detections].sort((a, b) => a.distance - b.distance),
    [detections]
  )
  const visibleDetections = sortedDetections.slice(0, maxVisible)
  const emergencyCount = sortedDetections.filter((d) => d.distance < 1.5).length

  return (
    <Card variant="elevated" padding="md" className={cn('overflow-hidden', className)}>
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-cobalt text-cobalt-ink">
            <ScanEye className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle>Objects Detected</CardTitle>
        </div>
        <div className="flex items-center gap-1.5">
          {emergencyCount > 0 && (
            <Badge variant="danger" size="sm" dot>
              {emergencyCount} Alert
            </Badge>
          )}
          <Badge variant={detections.length > 0 ? 'primary' : 'neutral'} size="sm">
            {detections.length}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading && detections.length === 0 ? (
          <div className="space-y-2.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl border border-border-subtle bg-bg-secondary"
              />
            ))}
          </div>
        ) : detections.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border-default bg-bg-tertiary px-4 py-6 text-center">
            <p className="text-sm font-bold text-text-secondary">No objects in frame yet</p>
            <p className="mt-1 text-xs text-text-muted">
              YOLOv8n detects 80+ classes with distance and direction
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {visibleDetections.map((detection, index) => (
                <DetectionCard
                  key={`${detection.label}-${detection.direction}-${index}`}
                  detection={detection}
                  index={index}
                  onSpeak={onSpeak}
                  isEmergency={detection.distance < 1.5}
                />
              ))}
            </div>
            {detections.length > maxVisible && (
              <p className="pt-1 text-center text-xs font-medium text-text-muted">
                +{detections.length - maxVisible} more objects in frame
              </p>
            )}
            {onAnnounceAll && (
              <Button variant="secondary" size="sm" onClick={onAnnounceAll} className="mt-2 w-full">
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                Announce All Objects ({detections.length})
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
