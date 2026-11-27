import { useCallback, useEffect, useRef } from 'react'
import {
  createHistoryTracker,
  processDetectionFrame,
  recordScanSession,
  type HistoryTracker,
} from '../services/historyService.ts'
import type { Detection } from '../types/detection.ts'
import type { HistoryEntry, Stats } from '../types/history.ts'

type PersistFn = (history: readonly HistoryEntry[], stats: Stats) => void
type PersistStatsFn = (stats: Stats) => void

/**
 * Records scan history from inference frames and session starts.
 * LocalStorage is written only when history/stats change — never every frame.
 */
export function useHistoryRecorder(options: {
  enabled: boolean
  history: readonly HistoryEntry[]
  stats: Stats
  persist: PersistFn
  persistStats: PersistStatsFn
}) {
  const { enabled, history, stats, persist, persistStats } = options

  const trackerRef = useRef<HistoryTracker>(createHistoryTracker())
  const historyRef = useRef(history)
  const statsRef = useRef(stats)
  const persistRef = useRef(persist)
  const persistStatsRef = useRef(persistStats)
  const sessionCountedRef = useRef(false)

  useEffect(() => {
    historyRef.current = history
  }, [history])

  useEffect(() => {
    statsRef.current = stats
  }, [stats])

  useEffect(() => {
    persistRef.current = persist
  }, [persist])

  useEffect(() => {
    persistStatsRef.current = persistStats
  }, [persistStats])

  useEffect(() => {
    if (enabled) return
    trackerRef.current = createHistoryTracker()
    sessionCountedRef.current = false
  }, [enabled])

  /** Call on each Start / Retry so a new Start→live cycle can count a session. */
  const beginSession = useCallback(() => {
    trackerRef.current = createHistoryTracker()
    sessionCountedRef.current = false
  }, [])

  const noteSessionReady = useCallback(() => {
    if (!enabled || sessionCountedRef.current) return
    sessionCountedRef.current = true
    const next = recordScanSession(statsRef.current)
    statsRef.current = next
    persistStatsRef.current(next)
  }, [enabled])

  const onInference = useCallback(
    (detections: readonly Detection[], atMs: number) => {
      if (!enabled) return
      const result = processDetectionFrame(
        trackerRef.current,
        historyRef.current,
        statsRef.current,
        detections,
        atMs,
        new Date(atMs).toISOString(),
      )
      trackerRef.current = result.tracker
      if (!result.changed) return
      historyRef.current = result.history
      statsRef.current = result.stats
      persistRef.current(result.history, result.stats)
    },
    [enabled],
  )

  return { onInference, noteSessionReady, beginSession }
}
