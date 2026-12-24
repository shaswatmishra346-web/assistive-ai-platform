'use client'

import Head from 'next/head'
import { useEffect, useRef, useState, useCallback } from 'react'
import { AppShell } from '@/components/app/AppShell'
import type { CameraViewRef } from '@/components/app/CameraView'
import { useHapticFeedback } from '@/hooks/useHapticFeedback'
import { useVoiceCommands } from '@/hooks/useVoiceCommands'
import { shouldSpeakSceneChange } from '@/lib/changeDetection'
import {
  formatObjectAnnouncement,
  getBcp47Locale,
  getLocalizedPhrase,
  pickVoiceForLang,
  type SpeechLang,
} from '@/lib/speechLocale'
import type { Detection, EmergencyAlert, OCRResult, WSMessage } from '@/lib/types'

const MAX_FRAME_BASE64_LENGTH = 680_000 // ~500KB decoded JPEG limit matching backend

function resolveBackendHttpUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_BACKEND_URL
  if (envUrl) return envUrl.replace(/\/$/, '')
  if (typeof window === 'undefined') return 'http://localhost:8000'
  const protocol = window.location.protocol
  const host =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'localhost:8000'
      : `${window.location.hostname}:8000`
  return `${protocol}//${host}`
}

function resolveWebSocketUrl(clientId: string): string {
  const envUrl = process.env.NEXT_PUBLIC_BACKEND_URL
  if (envUrl) {
    try {
      const parsed = new URL(envUrl)
      const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:'
      return `${wsProtocol}//${parsed.host}/ws/${clientId}`
    } catch {
      // Fall through to auto-detect
    }
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const backendHost =
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'localhost:8000'
      : `${window.location.hostname}:8000`
  return `${protocol}//${backendHost}/ws/${clientId}`
}

export default function AssistiveApp() {
  const webcamRef = useRef<CameraViewRef>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const isUnmountedRef = useRef(false)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectAttemptRef = useRef(0)
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastFrameTimeRef = useRef(0)
  const frameInFlightRef = useRef(false)
  const frameInFlightAtRef = useRef(0)
  const lastEmergencyAlertKeyRef = useRef('')
  const emergencyDebounceRef = useRef(0)
  const lastSpokenDescriptionRef = useRef('')
  const clientIdRef = useRef('')

  const [isConnected, setIsConnected] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [detections, setDetections] = useState<Detection[]>([])
  const [ocrResults, setOcrResults] = useState<OCRResult[]>([])
  const [sceneDescription, setSceneDescription] = useState('')
  const [error, setError] = useState('')
  const [fps, setFps] = useState(0)
  const [latency, setLatency] = useState(0)
  const [frameWidth, setFrameWidth] = useState(0)
  const [frameHeight, setFrameHeight] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [autoDescribe, setAutoDescribe] = useState(false)
  const [highContrast, setHighContrast] = useState(false)
  const [speechLang, setSpeechLang] = useState<SpeechLang>('en')
  const [speechRate, setSpeechRate] = useState(1.1)
  const [speechVolume, setSpeechVolume] = useState(1.0)
  const [offlineMode, setOfflineMode] = useState(false)
  const [vlmSource, setVlmSource] = useState('unknown')
  const [vlmFallback, setVlmFallback] = useState(false)
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlert[]>([])
  const [suppressedUpdates, setSuppressedUpdates] = useState(0)

  const {
    isSupported: hapticsSupported,
    isEnabled: hapticsEnabled,
    toggle: toggleHaptics,
    vibrateHazard,
    vibrateAck,
  } = useHapticFeedback()

  // Refs for latest state inside stable WebSocket callbacks (prevents reconnect loops!)
  const autoDescribeRef = useRef(autoDescribe)
  const isMutedRef = useRef(isMuted)
  const isPausedRef = useRef(isPaused)
  const speechLangRef = useRef<SpeechLang>(speechLang)
  const speechRateRef = useRef(speechRate)
  const speechVolumeRef = useRef(speechVolume)
  const detectionsRef = useRef(detections)
  const ocrResultsRef = useRef(ocrResults)

  useEffect(() => {
    autoDescribeRef.current = autoDescribe
  }, [autoDescribe])
  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])
  useEffect(() => {
    isPausedRef.current = isPaused
  }, [isPaused])
  useEffect(() => {
    speechLangRef.current = speechLang
  }, [speechLang])
  useEffect(() => {
    speechRateRef.current = speechRate
  }, [speechRate])
  useEffect(() => {
    speechVolumeRef.current = speechVolume
  }, [speechVolume])
  useEffect(() => {
    detectionsRef.current = detections
  }, [detections])
  useEffect(() => {
    ocrResultsRef.current = ocrResults
  }, [ocrResults])

  // Load saved preferences once on mount
  useEffect(() => {
    clientIdRef.current = 'client_' + Math.random().toString(36).slice(2, 11)
    const savedAuto = localStorage.getItem('autoDescribe')
    const savedContrast = localStorage.getItem('highContrast')
    const savedLang = localStorage.getItem('speechLang')
    const savedRate = localStorage.getItem('speechRate')
    const savedVolume = localStorage.getItem('speechVolume')
    const savedMuted = localStorage.getItem('isMuted')

    if (savedAuto !== null) setAutoDescribe(savedAuto === 'true')
    if (savedMuted !== null) setIsMuted(savedMuted === 'true')
    if (savedLang === 'en' || savedLang === 'hi') setSpeechLang(savedLang)
    if (savedRate !== null) {
      const parsed = parseFloat(savedRate)
      if (!Number.isNaN(parsed)) setSpeechRate(Math.min(1.8, Math.max(0.7, parsed)))
    }
    if (savedVolume !== null) {
      const parsed = parseFloat(savedVolume)
      if (!Number.isNaN(parsed)) setSpeechVolume(Math.min(1.0, Math.max(0.1, parsed)))
    }
    if (savedContrast === 'true') {
      setHighContrast(true)
      document.documentElement.classList.add('high-contrast')
    }
  }, [])

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsSpeaking(false)
    if (typeof document !== 'undefined') {
      document.body.classList.remove('emergency-speaking')
    }
  }, [])

  const speakText = useCallback((text: string, isEmergency = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) return
    if (isMutedRef.current && !isEmergency) return

    const synth = window.speechSynthesis
    if (isEmergency) {
      synth.cancel()
      document.body.classList.add('emergency-speaking')
    }

    const utterance = new SpeechSynthesisUtterance(text)
    const activeLang = speechLangRef.current
    utterance.lang = getBcp47Locale(activeLang)
    const matchedVoice = pickVoiceForLang(activeLang)
    if (matchedVoice) utterance.voice = matchedVoice
    utterance.rate = isEmergency ? Math.min(1.4, speechRateRef.current + 0.15) : speechRateRef.current
    utterance.volume = isEmergency ? 1.0 : speechVolumeRef.current
    utterance.pitch = isEmergency ? 1.08 : 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => {
      setIsSpeaking(false)
      if (isEmergency) document.body.classList.remove('emergency-speaking')
    }
    utterance.onerror = () => {
      setIsSpeaking(false)
      if (isEmergency) document.body.classList.remove('emergency-speaking')
    }

    synth.speak(utterance)
  }, [])

  const sendFramePayload = useCallback((base64: string, forceDescribe = false) => {
    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) return false
    if (base64.length > MAX_FRAME_BASE64_LENGTH) return false
    frameInFlightRef.current = true
    frameInFlightAtRef.current = performance.now()
    ws.send(
      JSON.stringify({
        frame: base64,
        timestamp: Date.now() / 1000,
        client_id: clientIdRef.current,
        force_describe: forceDescribe,
      })
    )
    return true
  }, [])

  const captureAndSend = useCallback(
    (forceDescribe = false) => {
      if (!webcamRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
        return false
      }
      const now = performance.now()
      // Backpressure: wait for previous inference response (safety timeout: 6s)
      if (!forceDescribe && frameInFlightRef.current && now - frameInFlightAtRef.current < 6000) {
        return false
      }
      if (!forceDescribe && now - lastFrameTimeRef.current < 150) {
        return false
      }
      lastFrameTimeRef.current = now

      try {
        const imageSrc = webcamRef.current.getScreenshot('image/jpeg', 0.72)
        if (!imageSrc) return false
        const base64 = imageSrc.replace(/^data:image\/jpeg;base64,/, '')
        return sendFramePayload(base64, forceDescribe)
      } catch {
        return false
      }
    },
    [sendFramePayload]
  )

  const handleWSMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const data: WSMessage = JSON.parse(event.data)

        if (data.type === 'ping') {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'pong', timestamp: data.timestamp }))
          }
          return
        }
        if (data.type === 'pong' || data.type === 'frame_dropped') {
          frameInFlightRef.current = false
          return
        }

        if (data.type === 'mode_change') {
          setOfflineMode(Boolean(data.offline_mode))
          if (data.message) {
            setError(data.message)
          }
          return
        }

        if (data.error) {
          frameInFlightRef.current = false
          setError(data.error)
          setIsLoading(false)
          return
        }

        frameInFlightRef.current = false
        setError('')

        if (data.detections) setDetections(data.detections)
        if (data.ocr_results) setOcrResults(data.ocr_results)
        if (data.frame_width) setFrameWidth(data.frame_width)
        if (data.frame_height) setFrameHeight(data.frame_height)
        if (data.vlm_source) setVlmSource(data.vlm_source)
        if (data.vlm_fallback !== undefined) setVlmFallback(data.vlm_fallback)
        if (data.offline_mode !== undefined) setOfflineMode(data.offline_mode)
        if (typeof data.latency_ms === 'number') setLatency(data.latency_ms)
        if (typeof data.fps === 'number') setFps(data.fps)

        if (data.scene_description) {
          setSceneDescription(data.scene_description)
          if (autoDescribeRef.current) {
            if (shouldSpeakSceneChange(lastSpokenDescriptionRef.current, data.scene_description)) {
              lastSpokenDescriptionRef.current = data.scene_description
              speakText(data.scene_description)
            } else {
              setSuppressedUpdates((c) => c + 1)
            }
          }
        }

        if (data.emergency_alerts && data.emergency_alerts.length > 0) {
          setEmergencyAlerts(data.emergency_alerts)
          const nearest = Math.min(...data.emergency_alerts.map((a) => a.distance))
          vibrateHazard(nearest)
          const now = Date.now()
          for (const alert of data.emergency_alerts) {
            const alertKey = `${alert.type}_${alert.label}_${alert.direction}`
            if (
              alertKey !== lastEmergencyAlertKeyRef.current ||
              now - emergencyDebounceRef.current > 3500
            ) {
              speakText(alert.message, true)
              lastEmergencyAlertKeyRef.current = alertKey
              emergencyDebounceRef.current = now
            }
          }
          if (alertTimerRef.current) clearTimeout(alertTimerRef.current)
          alertTimerRef.current = setTimeout(() => setEmergencyAlerts([]), 5000)
        }

        setIsLoading(false)
      } catch (err) {
        console.error('Failed to parse WebSocket message:', err)
      }
    },
    [speakText, vibrateHazard]
  )

  // Keep latest message handler in a ref so toggling haptics/settings never drops the socket
  const handleWSMessageRef = useRef(handleWSMessage)
  useEffect(() => {
    handleWSMessageRef.current = handleWSMessage
  }, [handleWSMessage])

  // Stable single WebSocket lifecycle with clean unmount cancellation
  useEffect(() => {
    isUnmountedRef.current = false
    if (!clientIdRef.current) {
      clientIdRef.current = 'client_' + Math.random().toString(36).slice(2, 11)
    }

    const connect = () => {
      if (isUnmountedRef.current) return
      const wsUrl = resolveWebSocketUrl(clientIdRef.current)
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        if (isUnmountedRef.current) {
          ws.close()
          return
        }
        reconnectAttemptRef.current = 0
        frameInFlightRef.current = false
        setIsConnected(true)
        setOfflineMode(false)
        setError('')
      }

      ws.onmessage = (event) => handleWSMessageRef.current(event)

      ws.onerror = () => {
        if (!isUnmountedRef.current) {
          setError('Cannot reach backend on port 8000')
        }
      }

      ws.onclose = () => {
        if (isUnmountedRef.current) return
        frameInFlightRef.current = false
        setIsConnected(false)
        setOfflineMode(true)
        setFps(0)
        reconnectAttemptRef.current += 1
        const delay = Math.min(1000 * Math.pow(1.6, reconnectAttemptRef.current - 1), 15000)
        setError(`Disconnected — reconnecting in ${Math.round(delay / 1000)}s`)
        reconnectTimerRef.current = setTimeout(connect, delay)
      }
    }

    connect()

    return () => {
      isUnmountedRef.current = true
      frameInFlightRef.current = false
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current)
      if (alertTimerRef.current) clearTimeout(alertTimerRef.current)
      if (wsRef.current) {
        wsRef.current.onclose = null
        wsRef.current.close()
        wsRef.current = null
      }
      stopSpeaking()
    }
  }, [stopSpeaking])

  // Frame streaming loop (~8 FPS target keeps CPU smooth & responsive)
  useEffect(() => {
    if (!isConnected || isPaused) return
    const interval = setInterval(() => {
      if (!isPausedRef.current) {
        captureAndSend(false)
      }
    }, 125)
    return () => clearInterval(interval)
  }, [isConnected, isPaused, captureAndSend])

  const handleDescribeScene = useCallback(() => {
    vibrateAck()
    setIsLoading(true)
    const sent = captureAndSend(true)
    if (!sent) {
      // Fallback: if no frame captured or disconnected, clear spinner after short notice
      setIsLoading(false)
      if (sceneDescription) {
        speakText(sceneDescription)
      } else {
        setError(
          isConnected
            ? 'Waiting for camera frame (or upload a photo to analyze).'
            : 'Backend is offline. Start FastAPI on port 8000 to analyze scenes.'
        )
      }
    }
  }, [captureAndSend, isConnected, sceneDescription, speakText, vibrateAck])

  const handleAnalyzeImage = useCallback(
    async (base64: string) => {
      setIsLoading(true)
      setError('')
      // Prefer WebSocket pipeline so detections, OCR, and scene description run together
      if (sendFramePayload(base64, true)) {
        return
      }
      // Graceful REST fallback message when WebSocket isn't connected
      try {
        const base = resolveBackendHttpUrl()
        const res = await fetch(`${base}/api/describe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ frame: base64 }),
        })
        if (!res.ok) throw new Error(`Server responded ${res.status}`)
        const data = await res.json()
        const desc = data?.description?.description
        if (desc) {
          setSceneDescription(desc)
          setVlmSource(data?.description?.source || 'unknown')
          setVlmFallback(Boolean(data?.description?.fallback))
        }
      } catch {
        setError('Backend offline — start FastAPI on port 8000 to analyze uploaded photos.')
      } finally {
        setIsLoading(false)
      }
    },
    [sendFramePayload]
  )

  const handleAnnounceObjects = useCallback(() => {
    const items = detectionsRef.current
    const lang = speechLangRef.current
    const text =
      items.length > 0
        ? items
            .slice(0, 6)
            .sort((a, b) => a.distance - b.distance)
            .map((d) => formatObjectAnnouncement(d.label, d.distance, d.direction, lang))
            .join('. ')
        : getLocalizedPhrase('noObjects', lang)
    speakText(text)
  }, [speakText])

  const handleReadText = useCallback(() => {
    const items = ocrResultsRef.current
    const lang = speechLangRef.current
    const text =
      items.length > 0 ? items.map((o) => o.text).join('. ') : getLocalizedPhrase('noText', lang)
    speakText(text)
  }, [speakText])

  const handleToggleAutoDescribe = useCallback(() => {
    setAutoDescribe((prev) => {
      const next = !prev
      localStorage.setItem('autoDescribe', String(next))
      return next
    })
  }, [])

  const handleToggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev
      localStorage.setItem('highContrast', String(next))
      document.documentElement.classList.toggle('high-contrast', next)
      return next
    })
  }, [])

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev
      localStorage.setItem('isMuted', String(next))
      if (next) stopSpeaking()
      return next
    })
  }, [stopSpeaking])

  const handleSpeechRateChange = useCallback((rate: number) => {
    setSpeechRate(rate)
    localStorage.setItem('speechRate', String(rate))
  }, [])

  const handleSpeechVolumeChange = useCallback((vol: number) => {
    setSpeechVolume(vol)
    localStorage.setItem('speechVolume', String(vol))
  }, [])

  const handleSpeechLangChange = useCallback(
    (lang: SpeechLang) => {
      setSpeechLang(lang)
      speechLangRef.current = lang
      localStorage.setItem('speechLang', lang)
      speakText(getLocalizedPhrase(lang === 'hi' ? 'switchedHi' : 'switchedEn', lang))
    },
    [speakText]
  )

  const voice = useVoiceCommands(
    {
      onDescribeScene: handleDescribeScene,
      onAnnounceObjects: handleAnnounceObjects,
      onReadText: handleReadText,
      onPause: () => setIsPaused(true),
      onResume: () => setIsPaused(false),
      onMute: () => {
        setIsMuted(true)
        localStorage.setItem('isMuted', 'true')
        stopSpeaking()
      },
      onUnmute: () => {
        setIsMuted(false)
        localStorage.setItem('isMuted', 'false')
      },
      onToggleHighContrast: handleToggleHighContrast,
      onStopSpeaking: stopSpeaking,
    },
    isSpeaking,
    speechLang
  )

  // Keyboard-first accessibility shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      switch (e.key.toLowerCase()) {
        case 'd':
          e.preventDefault()
          handleDescribeScene()
          break
        case 'o':
          e.preventDefault()
          handleAnnounceObjects()
          break
        case 'r':
          e.preventDefault()
          handleReadText()
          break
        case 'm':
          e.preventDefault()
          handleToggleMute()
          break
        case 'v':
          e.preventDefault()
          voice.toggle()
          break
        case 'h':
          e.preventDefault()
          handleToggleHighContrast()
          break
        case ' ':
          if (target?.tagName === 'BUTTON' || target?.tagName === 'A') return
          e.preventDefault()
          setIsPaused((p) => !p)
          break
        case 'escape':
          stopSpeaking()
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    handleDescribeScene,
    handleAnnounceObjects,
    handleReadText,
    handleToggleMute,
    handleToggleHighContrast,
    stopSpeaking,
    voice,
  ])

  return (
    <>
      <Head>
        <title>Live Assistant — Assistive AI Platform</title>
      </Head>
      <AppShell
        isConnected={isConnected}
        isPaused={isPaused}
        detections={detections}
        ocrResults={ocrResults}
        sceneDescription={sceneDescription}
        isLoading={isLoading}
        isSpeaking={isSpeaking}
        isMuted={isMuted}
        fps={fps}
        latency={latency}
        frameWidth={frameWidth}
        frameHeight={frameHeight}
        error={error}
        onSpeak={(text) => speakText(text, false)}
        onStopSpeaking={stopSpeaking}
        onDescribeScene={handleDescribeScene}
        onAnnounceObjects={handleAnnounceObjects}
        onReadText={handleReadText}
        onTogglePause={() => setIsPaused((p) => !p)}
        onToggleMute={handleToggleMute}
        onToggleVoice={voice.toggle}
        onToggleAutoDescribe={handleToggleAutoDescribe}
        onToggleHighContrast={handleToggleHighContrast}
        onToggleHaptics={toggleHaptics}
        onSpeechRateChange={handleSpeechRateChange}
        onSpeechVolumeChange={handleSpeechVolumeChange}
        onSpeechLangChange={handleSpeechLangChange}
        onAnalyzeImage={handleAnalyzeImage}
        autoDescribe={autoDescribe}
        highContrast={highContrast}
        hapticsEnabled={hapticsEnabled}
        hapticsSupported={hapticsSupported}
        isVoiceListening={voice.isListening}
        voiceSupported={voice.isSupported}
        voiceLastCommand={voice.lastCommand}
        voiceError={voice.error}
        suppressedUpdates={suppressedUpdates}
        speechLang={speechLang}
        speechRate={speechRate}
        speechVolume={speechVolume}
        offlineMode={offlineMode}
        vlmSource={vlmSource}
        vlmFallback={vlmFallback}
        emergencyAlerts={emergencyAlerts}
        onDismissAlerts={() => setEmergencyAlerts([])}
        cameraRef={webcamRef as React.RefObject<CameraViewRef>}
      />
    </>
  )
}
