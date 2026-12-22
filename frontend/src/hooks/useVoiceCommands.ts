'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getBcp47Locale, type SpeechLang } from '@/lib/speechLocale'

export interface VoiceCommandHandlers {
  onDescribeScene: () => void
  onAnnounceObjects: () => void
  onReadText: () => void
  onPause: () => void
  onResume: () => void
  onMute: () => void
  onUnmute: () => void
  onToggleHighContrast: () => void
  onStopSpeaking: () => void
}

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{
    isFinal: boolean
    0: { transcript: string }
  }>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  // eslint-disable-next-line no-unused-vars
  onresult: ((_event: SpeechRecognitionEventLike) => void) | null
  // eslint-disable-next-line no-unused-vars
  onerror: ((_event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return win.SpeechRecognition || win.webkitSpeechRecognition || null
}

function matchVoiceCommand(
  rawTranscript: string,
  handlers: VoiceCommandHandlers
): string | null {
  const text = rawTranscript.toLowerCase().trim()
  if (!text) return null

  if (/\b(stop|cancel|shut up|ruko|band)\b|रुको|बंद/.test(text)) {
    handlers.onStopSpeaking()
    return 'Stop audio'
  }
  if (/\b(unmute|sound on|audio on|awaaz)\b|आवाज़/.test(text)) {
    handlers.onUnmute()
    return 'Unmute'
  }
  if (/\b(mute|quiet|silence|chup|shant)\b|चुप|शांत/.test(text)) {
    handlers.onMute()
    return 'Mute'
  }
  if (/\b(pause|freeze|thehro)\b|ठहरो/.test(text)) {
    handlers.onPause()
    return 'Pause'
  }
  if (/\b(resume|continue|go live|start|chalu)\b|चालू/.test(text)) {
    handlers.onResume()
    return 'Resume'
  }
  if (/\b(high contrast|contrast)\b/.test(text)) {
    handlers.onToggleHighContrast()
    return 'High contrast'
  }
  if (/\b(read|ocr|text|sign|label|padho|likha)\b|पढ़ो|लिखा/.test(text)) {
    handlers.onReadText()
    return 'Read text'
  }
  if (/\b(object|objects|obstacle|obstacles|around|detect|kya hai|aaspas)\b|आसपास/.test(text)) {
    handlers.onAnnounceObjects()
    return 'Announce objects'
  }
  if (/\b(describe|scene|ahead|look|what do you see|batao|dikhao)\b|बताओ|दिखाओ/.test(text)) {
    handlers.onDescribeScene()
    return 'Describe scene'
  }
  return null
}

export function useVoiceCommands(
  handlers: VoiceCommandHandlers,
  isSpeaking: boolean,
  lang: SpeechLang = 'en'
) {
  const [isSupported, setIsSupported] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [lastTranscript, setLastTranscript] = useState('')
  const [lastCommand, setLastCommand] = useState('')
  const [error, setError] = useState('')

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const wantsListeningRef = useRef(false)
  const isSpeakingRef = useRef(isSpeaking)
  const handlersRef = useRef(handlers)
  const lastTriggerRef = useRef(0)

  useEffect(() => {
    isSpeakingRef.current = isSpeaking
  }, [isSpeaking])

  useEffect(() => {
    handlersRef.current = handlers
  }, [handlers])

  useEffect(() => {
    setIsSupported(Boolean(getSpeechRecognitionCtor()))
  }, [])

  const stop = useCallback(() => {
    wantsListeningRef.current = false
    setIsListening(false)
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null
        recognitionRef.current.stop()
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null
    }
  }, [])

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor()
    if (!Ctor) {
      setError('Voice commands require Chrome, Edge, or Safari.')
      return
    }

    setError('')
    wantsListeningRef.current = true

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort()
      } catch {
        // Ignore abort errors
      }
    }

    const recognition = new Ctor()
    recognition.continuous = true
    recognition.interimResults = false
    recognition.lang = getBcp47Locale(lang)

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      // Avoid reacting to app's own spoken output unless user says "stop"
      let transcript = ''
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' '
        }
      }
      const cleaned = transcript.trim()
      if (!cleaned) return

      setLastTranscript(cleaned)

      const now = Date.now()
      if (now - lastTriggerRef.current < 900) return

      if (isSpeakingRef.current && !/\b(stop|cancel|mute)\b/i.test(cleaned)) {
        return
      }

      const matched = matchVoiceCommand(cleaned, handlersRef.current)
      if (matched) {
        lastTriggerRef.current = now
        setLastCommand(matched)
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setError('Microphone permission denied. Allow mic access to use voice commands.')
        wantsListeningRef.current = false
        setIsListening(false)
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setError(`Voice error: ${event.error}`)
      }
    }

    recognition.onend = () => {
      if (wantsListeningRef.current) {
        // Auto-restart continuous session cleanly
        try {
          recognition.start()
        } catch {
          setIsListening(false)
          wantsListeningRef.current = false
        }
      } else {
        setIsListening(false)
      }
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
      setIsListening(true)
    } catch {
      setError('Could not start microphone listener.')
      setIsListening(false)
      wantsListeningRef.current = false
    }
  }, [lang])

  const toggle = useCallback(() => {
    if (wantsListeningRef.current) stop()
    else start()
  }, [start, stop])

  useEffect(() => {
    return () => {
      stop()
    }
  }, [stop])

  return {
    isSupported,
    isListening,
    lastTranscript,
    lastCommand,
    error,
    start,
    stop,
    toggle,
  }
}
