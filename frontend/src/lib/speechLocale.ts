import type { Direction } from '@/lib/types'

export type SpeechLang = 'en' | 'hi'

export function getBcp47Locale(lang: SpeechLang): string {
  return lang === 'hi' ? 'hi-IN' : 'en-IN'
}

export function pickVoiceForLang(lang: SpeechLang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return null

  if (lang === 'hi') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'hi-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ||
      null
    )
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    null
  )
}

function directionText(direction: Direction, lang: SpeechLang): string {
  if (lang === 'hi') {
    if (direction === 'left') return 'बाएं'
    if (direction === 'right') return 'दाएं'
    return 'सामने'
  }
  if (direction === 'center') return 'ahead'
  return direction
}

export function formatObjectAnnouncement(
  label: string,
  distance: number,
  direction: Direction,
  lang: SpeechLang
): string {
  const dir = directionText(direction, lang)
  const dist = distance.toFixed(1)
  if (lang === 'hi') {
    return `${label}, ${dist} मीटर ${dir}`
  }
  return `${label} at ${dist} meters, ${dir}`
}

export function getLocalizedPhrase(
  key: 'noObjects' | 'noText' | 'switchedEn' | 'switchedHi',
  lang: SpeechLang
): string {
  if (key === 'switchedEn') return 'Speech language set to English'
  if (key === 'switchedHi') return 'भाषा हिंदी सेट की गई'
  if (lang === 'hi') {
    if (key === 'noObjects') return 'कोई वस्तु नहीं मिली'
    return 'कोई टेक्स्ट नहीं मिला'
  }
  if (key === 'noObjects') return 'No objects detected'
  return 'No text detected'
}
