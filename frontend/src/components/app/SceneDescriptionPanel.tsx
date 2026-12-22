'use client'

import * as React from 'react'
import { Loader2, Sparkles, Volume2 } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'

export interface SceneDescriptionPanelProps {
  description: string
  vlmSource?: string
  vlmFallback?: boolean
  isLoading?: boolean
  isSpeaking?: boolean
  // eslint-disable-next-line no-unused-vars
  onSpeak?: (_text: string) => void
  onDescribe?: () => void
  className?: string
}

function formatSourceLabel(source?: string): string {
  if (!source || source === 'unknown') return ''
  if (source === 'blip') return 'BLIP Vision'
  if (source === 'mini_llava' || source === 'llava' || source === 'llava_next') return 'LLaVA Vision'
  if (source === 'template') return 'Detection Summary'
  if (source === 'static') return 'Fallback'
  if (source === 'error') return 'Unavailable'
  return source.toUpperCase()
}

export function SceneDescriptionPanel({
  description,
  vlmSource = 'unknown',
  vlmFallback = false,
  isLoading = false,
  isSpeaking = false,
  onSpeak,
  onDescribe,
  className,
}: SceneDescriptionPanelProps) {
  const sourceLabel = formatSourceLabel(vlmSource)

  return (
    <Card variant="elevated" padding="md" className={className}>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-cobalt text-cobalt-ink">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle>Scene Description</CardTitle>
        </div>
        <div className="flex items-center gap-1.5">
          {sourceLabel && (
            <Badge variant={vlmFallback ? 'warning' : 'success'} size="sm">
              {sourceLabel}
            </Badge>
          )}
          {isLoading && (
            <Badge variant="signal" size="sm" dot>
              Analyzing
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <div
          className="min-h-[82px] rounded-xl border-2 border-border-default bg-bg-tertiary p-4"
          aria-live="polite"
        >
          {isLoading && !description ? (
            <div className="space-y-2.5" aria-hidden="true">
              <div className="h-4 w-4/5 animate-pulse rounded bg-bg-secondary" />
              <div className="h-4 w-full animate-pulse rounded bg-bg-secondary" />
              <div className="h-4 w-3/5 animate-pulse rounded bg-bg-secondary" />
            </div>
          ) : description ? (
            <p className="text-[15px] font-medium leading-relaxed text-text-primary">{description}</p>
          ) : (
            <p className="text-sm text-text-secondary">
              Select <span className="font-bold text-text-primary">Describe Now</span> (or press{' '}
              <kbd className="kbd-cap">D</kbd>) for a natural-language summary of what the camera sees.
            </p>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          onClick={() => description && onSpeak?.(description)}
          disabled={!description}
          className="flex-1"
        >
          {isSpeaking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {isSpeaking ? 'Speaking…' : 'Speak Scene'}
        </Button>
        {onDescribe && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onDescribe}
            disabled={isLoading}
            className="flex-1"
          >
            {isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Describe Now
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
