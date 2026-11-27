import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  canRunDetectionFrame,
  MIN_INFERENCE_INTERVAL_MS,
  nextInferenceDelayMs,
  shouldAcceptDetectionGeneration,
  UI_UPDATE_INTERVAL_MS,
} from '../lib/detectionLoop.ts'
import {
  detectObjects,
  loadDetectionModel,
  modelStatusFromPhase,
  resetDetectionModel,
  retryDetectionModel,
  subscribeModelLoad,
  type DetectionErrorInfo,
  type ModelLoadPhase,
} from '../services/detectionService.ts'
import type { Detection, ModelStatus } from '../types/detection.ts'

export interface UseObjectDetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>
  /** When true, begin (or keep) loading the singleton model. */
  wantModel: boolean
  /** When true, run the inference loop (camera live, not paused). */
  looping: boolean
  minScore: number
  /**
   * Called on every accepted inference (not UI-throttled).
   * Used by history recording — must stay free of React setState storms.
   */
  onInference?: (detections: readonly Detection[], atMs: number) => void
}

export interface UseObjectDetectionResult {
  modelStatus: ModelStatus
  loadPhase: ModelLoadPhase
  slowBackend: boolean
  detections: Detection[]
  /** Updated on every accepted inference (for overlay painting without React re-renders). */
  detectionsRef: RefObject<readonly Detection[]>
  error: DetectionErrorInfo | null
  retry: () => void
  clearDetections: () => void
  bumpGeneration: () => void
}

export function useObjectDetection({
  videoRef,
  wantModel,
  looping,
  minScore,
  onInference,
}: UseObjectDetectionOptions): UseObjectDetectionResult {
  const [modelStatus, setModelStatus] = useState<ModelStatus>('idle')
  const [loadPhase, setLoadPhase] = useState<ModelLoadPhase>('idle')
  const [slowBackend, setSlowBackend] = useState(false)
  const [error, setError] = useState<DetectionErrorInfo | null>(null)
  const [detections, setDetections] = useState<Detection[]>([])
  const detectionsRef = useRef<readonly Detection[]>([])

  const generationRef = useRef(0)
  const minScoreRef = useRef(minScore)
  const loopingRef = useRef(looping)
  const onInferenceRef = useRef(onInference)
  const lastUiUpdateRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const runningRef = useRef(false)

  useEffect(() => {
    minScoreRef.current = minScore
  }, [minScore])

  useEffect(() => {
    loopingRef.current = looping
  }, [looping])

  useEffect(() => {
    onInferenceRef.current = onInference
  }, [onInference])

  const bumpGeneration = useCallback(() => {
    generationRef.current += 1
    return generationRef.current
  }, [])

  const clearDetections = useCallback(() => {
    detectionsRef.current = []
    setDetections([])
  }, [])

  const clearTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
  }, [])

  useEffect(() => {
    return subscribeModelLoad((info) => {
      setLoadPhase(info.phase)
      setModelStatus(modelStatusFromPhase(info.phase))
      setSlowBackend(info.slowBackend)
      setError(info.error)
    })
  }, [])

  useEffect(() => {
    if (!wantModel) return

    let cancelled = false
    void loadDetectionModel().catch(() => {
      // Error surfaced via subscribeModelLoad.
      if (cancelled) return
    })

    return () => {
      cancelled = true
    }
  }, [wantModel])

  useEffect(() => {
    if (looping) return
    bumpGeneration()
    clearTimers()
    runningRef.current = false
  }, [looping, bumpGeneration, clearTimers])

  useEffect(() => {
    if (!looping || modelStatus !== 'ready') {
      return
    }

    const generation = bumpGeneration()
    let cancelled = false

    const schedule = (delayMs: number) => {
      if (cancelled || generationRef.current !== generation) return
      clearTimers()
      if (delayMs <= 0) {
        rafRef.current = requestAnimationFrame(() => {
          void tick()
        })
        return
      }
      timeoutRef.current = setTimeout(() => {
        rafRef.current = requestAnimationFrame(() => {
          void tick()
        })
      }, delayMs)
    }

    const publish = (next: Detection[]) => {
      detectionsRef.current = next
      onInferenceRef.current?.(next, Date.now())
      const now = performance.now()
      if (now - lastUiUpdateRef.current < UI_UPDATE_INTERVAL_MS && next.length > 0) {
        return
      }
      lastUiUpdateRef.current = now
      setDetections(next)
    }

    const tick = async () => {
      if (cancelled || !shouldAcceptDetectionGeneration(generationRef.current, generation)) return
      if (!loopingRef.current || runningRef.current) {
        schedule(MIN_INFERENCE_INTERVAL_MS)
        return
      }

      const video = videoRef.current
      const tabVisible = typeof document === 'undefined' ? true : !document.hidden
      if (!video || !canRunDetectionFrame(video, tabVisible)) {
        schedule(MIN_INFERENCE_INTERVAL_MS)
        return
      }

      runningRef.current = true
      const startedAt = performance.now()
      try {
        const result = await detectObjects(video, minScoreRef.current)
        if (cancelled || !shouldAcceptDetectionGeneration(generationRef.current, generation)) return
        publish(result)
        const duration = performance.now() - startedAt
        schedule(nextInferenceDelayMs(duration, performance.now(), startedAt))
      } catch {
        if (cancelled || !shouldAcceptDetectionGeneration(generationRef.current, generation)) return
        schedule(Math.max(MIN_INFERENCE_INTERVAL_MS, 250))
      } finally {
        runningRef.current = false
      }
    }

    schedule(0)

    return () => {
      cancelled = true
      bumpGeneration()
      clearTimers()
      runningRef.current = false
    }
  }, [looping, modelStatus, videoRef, bumpGeneration, clearTimers])

  useEffect(() => {
    return () => {
      bumpGeneration()
      clearTimers()
      runningRef.current = false
    }
  }, [bumpGeneration, clearTimers])

  const retry = useCallback(() => {
    bumpGeneration()
    clearDetections()
    setError(null)
    void retryDetectionModel().catch(() => {
      // Surfaced via subscribeModelLoad.
    })
  }, [bumpGeneration, clearDetections])

  return {
    modelStatus,
    loadPhase,
    slowBackend,
    detections,
    detectionsRef,
    error,
    retry,
    clearDetections,
    bumpGeneration,
  }
}

/** Test helper: dispose singleton between suites if needed. */
export function resetDetectionSingletonForTests(): void {
  resetDetectionModel()
}
