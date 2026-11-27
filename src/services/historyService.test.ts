import { describe, expect, it } from 'vitest'
import type { Detection } from '../types/detection.ts'
import type { HistoryEntry, Stats } from '../types/history.ts'
import {
  createHistoryTracker,
  emptyHistoryStats,
  HISTORY_CONFIRM_FRAMES,
  HISTORY_REAPPEAR_GAP_MS,
  HISTORY_RECENT_LIMIT,
  processDetectionFrame,
  queryHistory,
  recordScanSession,
  uniqueClassPresence,
  upsertSighting,
} from './historyService.ts'

function det(className: Detection['className'], score: number, x = 0): Detection {
  return { className, score, bbox: [x, 0, 10, 10] }
}

function runFrames(
  frames: Detection[][],
  startMs = 1_000_000,
  stepMs = 100,
  initialHistory: HistoryEntry[] = [],
  initialStats: Stats = { sessions: 0, totalDetections: 0 },
) {
  let tracker = createHistoryTracker()
  let history = initialHistory
  let stats = initialStats
  const allRecorded: string[] = []

  frames.forEach((frame, index) => {
    const nowMs = startMs + index * stepMs
    const nowIso = new Date(nowMs).toISOString()
    const result = processDetectionFrame(tracker, history, stats, frame, nowMs, nowIso)
    tracker = result.tracker
    history = result.history
    stats = result.stats
    for (const item of result.recorded) {
      allRecorded.push(item.className)
    }
  })

  return { tracker, history, stats, allRecorded }
}

describe('uniqueClassPresence', () => {
  it('keeps one row per class and the highest score', () => {
    const presence = uniqueClassPresence([
      det('bottle', 0.6, 0),
      det('bottle', 0.9, 40),
      det('cup', 0.7, 80),
    ])
    expect(presence).toEqual([
      { className: 'bottle', score: 0.9 },
      { className: 'cup', score: 0.7 },
    ])
  })

  it('returns an empty list for an empty frame', () => {
    expect(uniqueClassPresence([])).toEqual([])
  })
})

describe('processDetectionFrame', () => {
  it(`records one occurrence after ${HISTORY_CONFIRM_FRAMES} consecutive inferences`, () => {
    const { history, stats, allRecorded } = runFrames([
      [det('bottle', 0.7)],
      [det('bottle', 0.8)],
      [det('bottle', 0.91)],
    ])

    expect(allRecorded).toEqual(['bottle'])
    expect(stats.totalDetections).toBe(1)
    expect(history).toHaveLength(1)
    expect(history[0]?.className).toBe('bottle')
    expect(history[0]?.count).toBe(1)
    expect(history[0]?.lastScore).toBe(0.91)
    expect(history[0]?.bestScore).toBe(0.91)
    expect(history[0]?.recent).toHaveLength(1)
  })

  it('does not record before the third consecutive frame', () => {
    const { history, stats, allRecorded } = runFrames([[det('cup', 0.8)], [det('cup', 0.8)]])
    expect(allRecorded).toEqual([])
    expect(history).toEqual([])
    expect(stats.totalDetections).toBe(0)
  })

  it('resets the streak when a class is missing for a frame', () => {
    const { allRecorded, stats } = runFrames([
      [det('chair', 0.8)],
      [det('chair', 0.8)],
      [],
      [det('chair', 0.8)],
      [det('chair', 0.8)],
      [det('chair', 0.8)],
    ])
    expect(allRecorded).toEqual(['chair'])
    expect(stats.totalDetections).toBe(1)
  })

  it('counts duplicate boxes of the same class as a single presence', () => {
    const frame = [det('bottle', 0.5, 0), det('bottle', 0.95, 50), det('bottle', 0.7, 100)]
    const { allRecorded, history } = runFrames([frame, frame, frame])
    expect(allRecorded).toEqual(['bottle'])
    expect(history[0]?.lastScore).toBe(0.95)
    expect(history[0]?.count).toBe(1)
  })

  it('does not double-count while the class stays continuously present', () => {
    const frames = Array.from({ length: 10 }, () => [det('laptop', 0.8)])
    const { allRecorded, stats } = runFrames(frames)
    expect(allRecorded).toEqual(['laptop'])
    expect(stats.totalDetections).toBe(1)
  })

  it(`allows a new count only after the class is absent for ${HISTORY_REAPPEAR_GAP_MS}ms`, () => {
    const startMs = 2_000_000
    let tracker = createHistoryTracker()
    let history: HistoryEntry[] = []
    let stats: Stats = { sessions: 0, totalDetections: 0 }

    const step = (detections: Detection[], nowMs: number) => {
      const result = processDetectionFrame(
        tracker,
        history,
        stats,
        detections,
        nowMs,
        new Date(nowMs).toISOString(),
      )
      tracker = result.tracker
      history = result.history
      stats = result.stats
      return result
    }

    // First confirmation.
    expect(step([det('book', 0.7)], startMs).recorded).toHaveLength(0)
    expect(step([det('book', 0.7)], startMs + 100).recorded).toHaveLength(0)
    expect(step([det('book', 0.7)], startMs + 200).recorded).toHaveLength(1)

    // Leave the frame briefly — still locked.
    step([], startMs + 300)
    step([det('book', 0.8)], startMs + 400)
    step([det('book', 0.8)], startMs + 500)
    const stillLocked = step([det('book', 0.8)], startMs + 600)
    expect(stillLocked.recorded).toHaveLength(0)
    expect(stats.totalDetections).toBe(1)

    // Absent for a full 5 seconds, then confirm again.
    const goneAt = startMs + 700
    step([], goneAt)
    const returnAt = goneAt + HISTORY_REAPPEAR_GAP_MS
    expect(step([det('book', 0.88)], returnAt).recorded).toHaveLength(0)
    expect(step([det('book', 0.88)], returnAt + 100).recorded).toHaveLength(0)
    const second = step([det('book', 0.88)], returnAt + 200)
    expect(second.recorded).toHaveLength(1)
    expect(stats.totalDetections).toBe(2)
    expect(history[0]?.count).toBe(2)
    expect(history[0]?.bestScore).toBe(0.88)
  })

  it('does not write a change flag when only tracker state updates', () => {
    const tracker = createHistoryTracker()
    const result = processDetectionFrame(
      tracker,
      [],
      { sessions: 0, totalDetections: 0 },
      [det('mouse', 0.7)],
      1_000,
      new Date(1_000).toISOString(),
    )
    expect(result.changed).toBe(false)
    expect(result.recorded).toEqual([])
  })

  it('records several different classes from the same confirming frame', () => {
    const frame = [det('cup', 0.7), det('fork', 0.8)]
    const { allRecorded, stats } = runFrames([frame, frame, frame])
    expect(allRecorded.sort()).toEqual(['cup', 'fork'])
    expect(stats.totalDetections).toBe(2)
  })

  it(`keeps at most ${HISTORY_RECENT_LIMIT} recent sightings`, () => {
    let history: HistoryEntry[] = []
    for (let i = 0; i < HISTORY_RECENT_LIMIT + 5; i += 1) {
      history = upsertSighting(history, {
        className: 'clock',
        at: new Date(1_000_000 + i * 1000).toISOString(),
        score: 0.5 + (i % 40) / 100,
      })
    }
    expect(history[0]?.count).toBe(HISTORY_RECENT_LIMIT + 5)
    expect(history[0]?.recent).toHaveLength(HISTORY_RECENT_LIMIT)
  })
})

describe('recordScanSession', () => {
  it('increments sessions without touching total detections', () => {
    expect(recordScanSession({ sessions: 2, totalDetections: 9 })).toEqual({
      sessions: 3,
      totalDetections: 9,
    })
  })
})

describe('emptyHistoryStats', () => {
  it('clears history and stats together', () => {
    expect(emptyHistoryStats()).toEqual({
      history: [],
      stats: { sessions: 0, totalDetections: 0 },
    })
  })
})

describe('queryHistory', () => {
  const entries: HistoryEntry[] = [
    {
      className: 'bottle',
      firstSeenAt: '2026-11-27T08:00:00.000Z',
      lastSeenAt: '2026-11-27T10:00:00.000Z',
      lastScore: 0.7,
      bestScore: 0.9,
      count: 2,
      recent: [{ at: '2026-11-27T10:00:00.000Z', score: 0.7 }],
    },
    {
      className: 'chair',
      firstSeenAt: '2026-11-27T09:00:00.000Z',
      lastSeenAt: '2026-11-27T11:00:00.000Z',
      lastScore: 0.6,
      bestScore: 0.8,
      count: 5,
      recent: [{ at: '2026-11-27T11:00:00.000Z', score: 0.6 }],
    },
    {
      className: 'dog',
      firstSeenAt: '2026-11-26T08:00:00.000Z',
      lastSeenAt: '2026-11-26T08:00:00.000Z',
      lastScore: 0.5,
      bestScore: 0.5,
      count: 1,
      recent: [{ at: '2026-11-26T08:00:00.000Z', score: 0.5 }],
    },
  ]

  it('filters by category', () => {
    const result = queryHistory(entries, {
      search: '',
      category: 'Furniture',
      sort: 'newest',
      lang: 'en',
    })
    expect(result.map((e) => e.className)).toEqual(['chair'])
  })

  it('searches English and Indonesian names', () => {
    const byEn = queryHistory(entries, {
      search: 'bottle',
      category: 'all',
      sort: 'newest',
      lang: 'en',
    })
    expect(byEn.map((e) => e.className)).toEqual(['bottle'])

    const byId = queryHistory(entries, {
      search: 'botol',
      category: 'all',
      sort: 'newest',
      lang: 'id',
    })
    expect(byId.map((e) => e.className)).toEqual(['bottle'])
  })

  it('sorts by newest or most detections', () => {
    const newest = queryHistory(entries, {
      search: '',
      category: 'all',
      sort: 'newest',
      lang: 'en',
    })
    expect(newest.map((e) => e.className)).toEqual(['chair', 'bottle', 'dog'])

    const most = queryHistory(entries, {
      search: '',
      category: 'all',
      sort: 'most',
      lang: 'en',
    })
    expect(most.map((e) => e.className)).toEqual(['chair', 'bottle', 'dog'])
  })
})
