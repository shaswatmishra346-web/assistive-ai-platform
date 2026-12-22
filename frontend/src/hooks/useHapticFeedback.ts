'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
}

export function useHapticFeedback() {
  const [isSupported, setIsSupported] = useState(false)
  const [isEnabled, setIsEnabled] = useState(true)
  const lastPulseRef = useRef(0)

  useEffect(() => {
    setIsSupported(canVibrate())
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hapticsEnabled')
      if (saved !== null) setIsEnabled(saved === 'true')
    }
  }, [])

  const vibrateHazard = useCallback(
    (distanceMeters: number) => {
      if (!isEnabled || !canVibrate()) return
      const now = Date.now()

      if (distanceMeters < 1.0) {
        if (now - lastPulseRef.current < 1800) return
        lastPulseRef.current = now
        navigator.vibrate([140, 70, 140, 70, 220])
      } else if (distanceMeters < 1.5) {
        if (now - lastPulseRef.current < 2800) return
        lastPulseRef.current = now
        navigator.vibrate([120, 90, 120])
      }
    },
    [isEnabled]
  )

  const vibrateAck = useCallback(() => {
    if (!isEnabled || !canVibrate()) return
    navigator.vibrate(35)
  }, [isEnabled])

  const toggle = useCallback(() => {
    setIsEnabled((prev) => {
      const next = !prev
      localStorage.setItem('hapticsEnabled', String(next))
      if (next && canVibrate()) navigator.vibrate(35)
      return next
    })
  }, [])

  return {
    isSupported,
    isEnabled,
    toggle,
    vibrateHazard,
    vibrateAck,
  }
}
