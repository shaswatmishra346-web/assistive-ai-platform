'use client'

import * as React from 'react'
import { Check, Copy, FileText, Volume2 } from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils'
import type { OCRResult } from '@/lib/types'

export type { OCRResult }

export interface OCRPanelProps {
  results: OCRResult[]
  // eslint-disable-next-line no-unused-vars
  onSpeak?: (_text: string) => void
  maxVisible?: number
  className?: string
  isLoading?: boolean
}

export function OCRPanel({
  results,
  onSpeak,
  maxVisible = 8,
  className,
  isLoading = false,
}: OCRPanelProps) {
  const [copiedIndex, setCopiedIndex] = React.useState<number | null>(null)
  const visibleResults = results.slice(0, maxVisible)

  const handleCopy = React.useCallback(async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIndex(index)
      setTimeout(() => setCopiedIndex(null), 1500)
    } catch {
      // Clipboard API unavailable
    }
  }, [])

  return (
    <Card variant="elevated" padding="md" className={cn('overflow-hidden', className)}>
      <CardHeader className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-signal text-signal-ink border border-[#111316]/30">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </div>
          <CardTitle>Text Recognition (OCR)</CardTitle>
        </div>
        <Badge variant={results.length > 0 ? 'primary' : 'neutral'} size="sm">
          {results.length}
        </Badge>
      </CardHeader>

      <CardContent>
        {isLoading && results.length === 0 ? (
          <div className="space-y-2.5" aria-hidden="true">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl border border-border-subtle bg-bg-secondary"
              />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-border-default bg-bg-tertiary px-4 py-6 text-center">
            <p className="text-sm font-bold text-text-secondary">No readable text found</p>
            <p className="mt-1 text-xs text-text-muted">
              Point the camera at signs, labels, documents, or screens
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {visibleResults.map((result, index) => (
                <div
                  key={`${result.text}-${index}`}
                  className="flex items-center justify-between gap-2 rounded-xl border-2 border-border-subtle bg-bg-tertiary p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-mono text-sm font-semibold text-text-primary">
                      {result.text}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Badge variant="neutral" size="sm">
                        {Math.round(result.confidence * 100)}% conf
                      </Badge>
                      {result.was_corrected && (
                        <Badge variant="success" size="sm">
                          Corrected
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopy(result.text, index)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-default bg-bg-card text-text-primary transition hover:border-border-strong"
                      aria-label={`Copy text "${result.text}"`}
                      title="Copy text"
                    >
                      {copiedIndex === index ? (
                        <Check className="h-4 w-4 text-status-success" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                    {onSpeak && (
                      <button
                        type="button"
                        onClick={() => onSpeak(result.text)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border-default bg-bg-card text-text-primary transition hover:border-cobalt hover:bg-cobalt-soft hover:text-cobalt"
                        aria-label={`Read "${result.text}" aloud`}
                        title="Read aloud"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {results.length > maxVisible && (
              <p className="text-center text-xs font-medium text-text-muted">
                +{results.length - maxVisible} more text regions
              </p>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onSpeak?.(results.map((r) => r.text).join('. '))}
              className="mt-2 w-full"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              Read All Text ({results.length})
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
