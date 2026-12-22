export type Direction = 'left' | 'center' | 'right'

export interface Detection {
  bbox: [number, number, number, number]
  label: string
  confidence: number
  distance: number
  direction: Direction
}

export interface OCRResult {
  text: string
  original_text?: string
  confidence: number
  bbox?: number[][] | [number, number, number, number]
  was_corrected?: boolean
}

export interface EmergencyAlert {
  type: 'proximity' | 'approaching'
  label: string
  distance: number
  direction: string
  message: string
  approach_rate?: number
}

export interface WSMessage {
  detections?: Detection[]
  ocr_results?: OCRResult[]
  scene_description?: string
  vlm_source?: string
  vlm_fallback?: boolean
  offline_mode?: boolean
  emergency_alerts?: EmergencyAlert[]
  latency_ms?: number
  fps?: number
  frame_width?: number
  frame_height?: number
  error?: string
  type?: string
  message?: string
  reason?: string
  timestamp?: number
}
