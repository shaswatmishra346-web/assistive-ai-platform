'use client'

import * as React from 'react'
import Webcam from 'react-webcam'
import {
  Camera,
  CameraOff,
  FlipHorizontal2,
  ImageUp,
  RefreshCw,
  ShieldAlert,
  SwitchCamera,
  X,
} from 'lucide-react'
import { cn, formatDistance } from '@/lib/utils'
import type { Detection, OCRResult } from '@/lib/types'

export interface CameraViewRef {
  // eslint-disable-next-line no-unused-vars
  getScreenshot: (_format?: string, _quality?: number) => string | null
  getVideoElement: () => HTMLVideoElement | null
  requestPermission: () => Promise<boolean>
}

export interface CameraViewProps {
  detections?: Detection[]
  ocrResults?: OCRResult[]
  frameWidth?: number
  frameHeight?: number
  showOverlay?: boolean
  isPaused?: boolean
  className?: string
  // eslint-disable-next-line no-unused-vars
  onError?: (_error: Error) => void
  onLoad?: () => void
  // eslint-disable-next-line no-unused-vars
  onAnalyzeImage?: (_base64: string, _previewUrl: string) => void
}

const MAX_SEND_WIDTH = 960

function isLikelyMobile(): boolean {
  if (typeof window === 'undefined') return false
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
}

function getObstacleColor(distance: number): string {
  if (distance < 1.5) return '#B42318'
  if (distance < 3.0) return '#FFD000'
  return '#0B6B3A'
}

export const CameraView = React.forwardRef<CameraViewRef, CameraViewProps>(
  (
    {
      detections = [],
      ocrResults = [],
      frameWidth = 0,
      frameHeight = 0,
      showOverlay = true,
      isPaused = false,
      className,
      onError,
      onLoad,
      onAnalyzeImage,
    },
    ref
  ) => {
    const webcamRef = React.useRef<Webcam>(null)
    const captureCanvasRef = React.useRef<HTMLCanvasElement | null>(null)
    const overlayCanvasRef = React.useRef<HTMLCanvasElement | null>(null)
    const containerRef = React.useRef<HTMLDivElement | null>(null)
    const fileInputRef = React.useRef<HTMLInputElement | null>(null)

    const [facingMode, setFacingMode] = React.useState<'user' | 'environment'>('environment')
    const [mirrored, setMirrored] = React.useState(false)
    const [isLoaded, setIsLoaded] = React.useState(false)
    const [hasError, setHasError] = React.useState(false)
    const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
    const [isInsecureContext, setIsInsecureContext] = React.useState(false)
    const [retryKey, setRetryKey] = React.useState(0)
    const [uploadedPreview, setUploadedPreview] = React.useState<string | null>(null)
    const [uploadedDims, setUploadedDims] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 })

    React.useEffect(() => {
      if (typeof window === 'undefined') return
      setFacingMode(isLikelyMobile() ? 'environment' : 'user')
      if (!window.isSecureContext) {
        setIsInsecureContext(true)
        setErrorMessage(
          'Live camera requires HTTPS or localhost. Upload a photo below to test all AI models.'
        )
      }
    }, [])

    const videoConstraints = React.useMemo<MediaTrackConstraints>(
      () => ({
        facingMode: { ideal: facingMode },
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 },
      }),
      [facingMode]
    )

    const getVideoElement = React.useCallback((): HTMLVideoElement | null => {
      return webcamRef.current?.video || null
    }, [])

    const captureFrame = React.useCallback(
      (format = 'image/jpeg', quality = 0.72): string | null => {
        if (uploadedPreview) return null
        const video = getVideoElement()
        if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
          return null
        }

        const scale = video.videoWidth > MAX_SEND_WIDTH ? MAX_SEND_WIDTH / video.videoWidth : 1
        const targetW = Math.max(64, Math.round(video.videoWidth * scale))
        const targetH = Math.max(64, Math.round(video.videoHeight * scale))

        if (!captureCanvasRef.current) {
          captureCanvasRef.current = document.createElement('canvas')
        }
        const canvas = captureCanvasRef.current
        if (canvas.width !== targetW) canvas.width = targetW
        if (canvas.height !== targetH) canvas.height = targetH

        const ctx = canvas.getContext('2d')
        if (!ctx) return null

        ctx.save()
        if (mirrored) {
          ctx.translate(targetW, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(video, 0, 0, targetW, targetH)
        ctx.restore()

        return canvas.toDataURL(format, quality)
      },
      [getVideoElement, mirrored, uploadedPreview]
    )

    const requestPermission = React.useCallback(async (): Promise<boolean> => {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setHasError(true)
        setErrorMessage('Camera API is not available in this browser.')
        return false
      }
      setHasError(false)
      setErrorMessage(null)
      setIsLoaded(false)
      setUploadedPreview(null)
      setRetryKey((k) => k + 1)
      return true
    }, [])

    React.useImperativeHandle(ref, () => ({
      getScreenshot: captureFrame,
      getVideoElement,
      requestPermission,
    }))

    const handleUserMedia = React.useCallback(() => {
      setIsLoaded(true)
      setHasError(false)
      setErrorMessage(null)
      onLoad?.()
    }, [onLoad])

    const handleUserMediaError = React.useCallback(
      (err: string | DOMException) => {
        setHasError(true)
        setIsLoaded(false)
        const name = typeof err === 'string' ? err : err?.name || 'Error'
        let friendly = 'Unable to start camera. Check permissions or upload a photo instead.'
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          friendly =
            'Camera permission was denied. Allow camera access in your browser bar, or upload a photo to analyze.'
        } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
          friendly =
            'No camera detected on this device. Upload any photo below to run detection, OCR, and scene description.'
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          friendly = 'Your camera is currently in use by another app. Close it and retry.'
        } else if (name === 'OverconstrainedError') {
          friendly = 'Requested resolution is not supported by this camera. Try switching cameras.'
        }
        setErrorMessage(friendly)
        onError?.(err instanceof Error ? err : new Error(friendly))
      },
      [onError]
    )

    const handleFileSelected = React.useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = () => {
          const dataUrl = reader.result as string
          const img = new Image()
          img.onload = () => {
            const scale = img.width > MAX_SEND_WIDTH ? MAX_SEND_WIDTH / img.width : 1
            const targetW = Math.max(64, Math.round(img.width * scale))
            const targetH = Math.max(64, Math.round(img.height * scale))
            const canvas = document.createElement('canvas')
            canvas.width = targetW
            canvas.height = targetH
            const ctx = canvas.getContext('2d')
            if (!ctx) return
            ctx.drawImage(img, 0, 0, targetW, targetH)
            const resizedUrl = canvas.toDataURL('image/jpeg', 0.8)
            const base64 = resizedUrl.replace(/^data:image\/jpeg;base64,/, '')
            setUploadedPreview(resizedUrl)
            setUploadedDims({ w: targetW, h: targetH })
            onAnalyzeImage?.(base64, resizedUrl)
          }
          img.src = dataUrl
        }
        reader.readAsDataURL(file)
        e.target.value = ''
      },
      [onAnalyzeImage]
    )

    React.useEffect(() => {
      const canvas = overlayCanvasRef.current
      const container = containerRef.current
      if (!canvas || !container) return

      const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
      const cw = container.clientWidth
      const ch = container.clientHeight
      if (cw === 0 || ch === 0) return

      canvas.width = Math.round(cw * dpr)
      canvas.height = Math.round(ch * dpr)
      canvas.style.width = `${cw}px`
      canvas.style.height = `${ch}px`

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cw, ch)

      if (!showOverlay) return

      const video = getVideoElement()
      const srcW = frameWidth || (uploadedPreview ? uploadedDims.w : video?.videoWidth || 0)
      const srcH = frameHeight || (uploadedPreview ? uploadedDims.h : video?.videoHeight || 0)
      if (!srcW || !srcH) return

      const mediaAspect = srcW / srcH
      const containerAspect = cw / ch
      let drawW = cw
      let drawH = ch
      let offsetX = 0
      let offsetY = 0
      if (mediaAspect > containerAspect) {
        drawW = cw
        drawH = cw / mediaAspect
        offsetY = (ch - drawH) / 2
      } else {
        drawH = ch
        drawW = ch * mediaAspect
        offsetX = (cw - drawW) / 2
      }

      const scaleX = drawW / srcW
      const scaleY = drawH / srcH

      // OCR polygons (dashed cobalt/yellow)
      ctx.save()
      for (const item of ocrResults) {
        if (!item.bbox || !Array.isArray(item.bbox[0])) continue
        const pts = item.bbox as number[][]
        if (pts.length >= 4) {
          ctx.beginPath()
          pts.forEach(([px, py], i) => {
            const x = offsetX + (mirrored && !uploadedPreview ? srcW - px : px) * scaleX
            const y = offsetY + py * scaleY
            if (i === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          })
          ctx.closePath()
          ctx.strokeStyle = '#FFD000'
          ctx.lineWidth = 2.5
          ctx.setLineDash([6, 4])
          ctx.stroke()
          ctx.setLineDash([])
        }
      }
      ctx.restore()

      // Object detection signage boxes
      for (const det of detections) {
        const [bx1, by1, bx2, by2] = det.bbox
        const rawX1 = mirrored && !uploadedPreview ? srcW - bx2 : bx1
        const rawX2 = mirrored && !uploadedPreview ? srcW - bx1 : bx2
        const x = offsetX + rawX1 * scaleX
        const y = offsetY + by1 * scaleY
        const w = Math.max(2, (rawX2 - rawX1) * scaleX)
        const h = Math.max(2, (by2 - by1) * scaleY)
        const color = getObstacleColor(det.distance)
        const inkOnTag = det.distance >= 1.5 && det.distance < 3.0 ? '#111316' : '#FFFFFF'

        ctx.strokeStyle = color
        ctx.lineWidth = det.distance < 1.5 ? 3.5 : 2.5
        ctx.strokeRect(x, y, w, h)

        const label = `${det.label.toUpperCase()} · ${formatDistance(det.distance)}`
        ctx.font = '700 11px "JetBrains Mono", Consolas, monospace'
        const textWidth = ctx.measureText(label).width
        const pillW = textWidth + 14
        const pillH = 22
        const pillX = Math.max(4, Math.min(cw - pillW - 4, x))
        const pillY = y >= pillH + 4 ? y - pillH - 2 : y + 4

        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(pillX, pillY, pillW, pillH, 4)
        ctx.fill()

        ctx.fillStyle = inkOnTag
        ctx.fillText(label, pillX + 7, pillY + 14.5)
      }
    }, [
      detections,
      ocrResults,
      frameWidth,
      frameHeight,
      showOverlay,
      mirrored,
      uploadedPreview,
      uploadedDims,
      getVideoElement,
    ])

    const showFallbackCard = !uploadedPreview && (isInsecureContext || hasError)

    return (
      <div
        ref={containerRef}
        className={cn(
          'relative flex w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-border-strong bg-[#15181E]',
          className
        )}
        role="region"
        aria-label="Live camera feed and detection overlay"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
          aria-label="Upload an image for analysis"
        />

        {uploadedPreview ? (
          <img
            src={uploadedPreview}
            alt="Uploaded photo for assistive AI analysis"
            className="h-full w-full object-contain"
          />
        ) : showFallbackCard ? (
          <div className="flex max-w-md flex-col items-center rounded-2xl border-2 border-border-default bg-bg-card px-6 py-8 text-center shadow-plate">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-cobalt text-cobalt-ink">
              {isInsecureContext ? (
                <ShieldAlert className="h-7 w-7" aria-hidden="true" />
              ) : (
                <CameraOff className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <h2 className="font-display text-lg font-extrabold text-text-primary">
              {isInsecureContext ? 'HTTPS Required for Live Camera' : 'Camera Unavailable'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              {errorMessage || 'Allow camera permissions or upload a photo to analyze.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary"
              >
                <ImageUp className="h-4 w-4" aria-hidden="true" />
                Upload Photo
              </button>
              <button type="button" onClick={requestPermission} className="btn-secondary">
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry Camera
              </button>
            </div>
          </div>
        ) : (
          <>
            <Webcam
              key={`${retryKey}-${facingMode}`}
              ref={webcamRef}
              audio={false}
              mirrored={mirrored}
              videoConstraints={videoConstraints}
              screenshotFormat="image/jpeg"
              screenshotQuality={0.72}
              onUserMedia={handleUserMedia}
              onUserMediaError={handleUserMediaError}
              className={cn(
                'h-full w-full object-contain transition-opacity duration-300',
                isLoaded ? 'opacity-100' : 'opacity-0'
              )}
            />
            {!isLoaded && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#15181E] text-white">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cobalt text-signal">
                  <Camera className="h-6 w-6 animate-pulse" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-white/85">Requesting camera access…</p>
              </div>
            )}
          </>
        )}

        <canvas
          ref={overlayCanvasRef}
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          aria-hidden="true"
        />

        {isPaused && !uploadedPreview && isLoaded && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/50">
            <div className="rounded-lg border-2 border-[#111316] bg-signal px-5 py-2 font-display text-sm font-extrabold uppercase tracking-wider text-signal-ink">
              Analysis Paused
            </div>
          </div>
        )}

        {/* Camera Toolbar */}
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2">
          {uploadedPreview ? (
            <button
              type="button"
              onClick={() => {
                setUploadedPreview(null)
                setRetryKey((k) => k + 1)
              }}
              className="btn-signal min-h-[40px] px-3.5 py-1.5 text-xs"
              aria-label="Close uploaded photo and return to live camera"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Back to Live
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 border-border-strong bg-bg-card text-text-primary transition hover:bg-signal hover:text-signal-ink"
                aria-label="Upload photo for analysis"
                title="Upload photo"
              >
                <ImageUp className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setMirrored((m) => !m)}
                className={cn(
                  'inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 transition',
                  mirrored
                    ? 'border-[#111316] bg-signal text-signal-ink'
                    : 'border-border-strong bg-bg-card text-text-primary hover:bg-bg-hover'
                )}
                aria-label={mirrored ? 'Disable mirror view' : 'Enable mirror view'}
                title="Mirror camera"
              >
                <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 border-border-strong bg-bg-card text-text-primary transition hover:bg-bg-hover"
                aria-label={`Switch to ${facingMode === 'environment' ? 'front' : 'rear'} camera`}
                title="Switch camera"
              >
                <SwitchCamera className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
    )
  }
)
CameraView.displayName = 'CameraView'

export default CameraView
