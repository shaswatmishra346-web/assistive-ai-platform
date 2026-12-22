import type { Detection } from '@/lib/types'

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'in', 'on', 'at', 'of', 'to', 'with', 'and', 'or', 'near', 'by',
])

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
  )
}

/**
 * Computes Jaccard similarity (0..1) between two scene captions
 * after stripping stop words and punctuation.
 */
export function captionSimilarity(prev: string, next: string): number {
  const a = tokenize(prev)
  const b = tokenize(next)
  if (a.size === 0 && b.size === 0) return 1
  if (a.size === 0 || b.size === 0) return 0

  let intersection = 0
  for (const token of a) {
    if (b.has(token)) intersection += 1
  }
  const union = a.size + b.size - intersection
  return union === 0 ? 1 : intersection / union
}

/**
 * Returns true only when a new caption represents a meaningful scene change
 * (prevents audio fatigue from slight phrasing jitter across frames).
 */
export function shouldSpeakSceneChange(
  previousCaption: string,
  nextCaption: string,
  minChangeThreshold = 0.35
): boolean {
  const cleanedNext = nextCaption.trim()
  if (!cleanedNext) return false
  if (!previousCaption.trim()) return true

  const similarity = captionSimilarity(previousCaption, cleanedNext)
  return 1 - similarity >= minChangeThreshold
}

/**
 * Compares consecutive detection lists and returns a concise spoken hint
 * only if a new object enters the scene or approaches significantly (>= 0.7m).
 */
export function detectSignificantObjectDelta(
  previous: Detection[],
  current: Detection[]
): string | null {
  if (current.length === 0) return null

  const prevClosest = new Map<string, number>()
  for (const d of previous) {
    const key = `${d.label.toLowerCase()}_${d.direction}`
    const existing = prevClosest.get(key)
    if (existing === undefined || d.distance < existing) {
      prevClosest.set(key, d.distance)
    }
  }

  for (const d of [...current].sort((a, b) => a.distance - b.distance)) {
    const key = `${d.label.toLowerCase()}_${d.direction}`
    const prevDist = prevClosest.get(key)
    if (prevDist === undefined && d.distance < 4.0) {
      return `${d.label} entered ${d.direction}, ${d.distance.toFixed(1)} meters`
    }
    if (prevDist !== undefined && prevDist - d.distance >= 0.7 && d.distance < 3.0) {
      return `${d.label} closer ${d.direction}, ${d.distance.toFixed(1)} meters`
    }
  }

  return null
}
