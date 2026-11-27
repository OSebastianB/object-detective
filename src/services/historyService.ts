import { categoryOf, type Category, type CocoClass } from '../data/categories.ts'
import { objectDisplayName } from '../data/objectDatabase.ts'
import type { Detection } from '../types/detection.ts'
import type { HistoryEntry, Stats } from '../types/history.ts'
import type { Lang } from '../types/object.ts'

/** Consecutive inferences required before one occurrence is recorded. */
export const HISTORY_CONFIRM_FRAMES = 3

/** A class must be absent at least this long before it can count again. */
export const HISTORY_REAPPEAR_GAP_MS = 5_000

/** Max recent sightings kept per class. */
export const HISTORY_RECENT_LIMIT = 20

export type ClassPresence = {
  className: CocoClass
  score: number
}

export type TrackerClassState = {
  streak: number
  /** True after an occurrence was counted during the current continuous presence. */
  counted: boolean
  /** Wall-clock ms when the class became absent; null while present. */
  absentSince: number | null
}

export type HistoryTracker = {
  classes: ReadonlyMap<CocoClass, TrackerClassState>
}

export type RecordedSighting = {
  className: CocoClass
  at: string
  score: number
}

export type ProcessFrameResult = {
  tracker: HistoryTracker
  history: HistoryEntry[]
  stats: Stats
  recorded: readonly RecordedSighting[]
  /** True only when history or stats changed (safe signal for LocalStorage writes). */
  changed: boolean
}

export type HistorySortMode = 'newest' | 'most'

export type HistoryQuery = {
  search: string
  category: Category | 'all'
  sort: HistorySortMode
  lang: Lang
}

export function createHistoryTracker(): HistoryTracker {
  return { classes: new Map() }
}

export function emptyHistoryStats(): { history: HistoryEntry[]; stats: Stats } {
  return {
    history: [],
    stats: { sessions: 0, totalDetections: 0 },
  }
}

/** Increment session count when Start Scanning reaches a live detection loop. */
export function recordScanSession(stats: Stats): Stats {
  return {
    sessions: stats.sessions + 1,
    totalDetections: stats.totalDetections,
  }
}

/**
 * Collapse a frame to one presence per class (duplicate boxes of the same class count once).
 * Score is the highest confidence among boxes of that class.
 */
export function uniqueClassPresence(detections: readonly Detection[]): ClassPresence[] {
  const best = new Map<CocoClass, number>()
  for (const detection of detections) {
    const prev = best.get(detection.className)
    if (prev === undefined || detection.score > prev) {
      best.set(detection.className, detection.score)
    }
  }
  return [...best.entries()].map(([className, score]) => ({ className, score }))
}

export function processDetectionFrame(
  tracker: HistoryTracker,
  history: readonly HistoryEntry[],
  stats: Stats,
  detections: readonly Detection[],
  nowMs: number,
  nowIso: string,
): ProcessFrameResult {
  const present = uniqueClassPresence(detections)
  const presentMap = new Map(present.map((item) => [item.className, item.score] as const))
  const nextClasses = new Map<CocoClass, TrackerClassState>()
  const recorded: RecordedSighting[] = []

  const known = new Set<CocoClass>([...tracker.classes.keys(), ...presentMap.keys()])

  for (const className of known) {
    const prev = tracker.classes.get(className) ?? {
      streak: 0,
      counted: false,
      absentSince: null,
    }
    const score = presentMap.get(className)

    if (score !== undefined) {
      let counted = prev.counted
      let streak = prev.streak

      if (prev.absentSince !== null) {
        const gap = nowMs - prev.absentSince
        if (gap >= HISTORY_REAPPEAR_GAP_MS) {
          counted = false
        }
        streak = 0
      }

      streak += 1

      if (streak >= HISTORY_CONFIRM_FRAMES && !counted) {
        recorded.push({ className, at: nowIso, score })
        counted = true
      }

      nextClasses.set(className, { streak, counted, absentSince: null })
    } else {
      const absentSince = prev.absentSince ?? nowMs
      nextClasses.set(className, {
        streak: 0,
        counted: prev.counted,
        absentSince,
      })
    }
  }

  if (recorded.length === 0) {
    return {
      tracker: { classes: nextClasses },
      history: [...history],
      stats: { ...stats },
      recorded,
      changed: false,
    }
  }

  let nextHistory = [...history]
  for (const sighting of recorded) {
    nextHistory = upsertSighting(nextHistory, sighting)
  }

  const nextStats: Stats = {
    sessions: stats.sessions,
    totalDetections: stats.totalDetections + recorded.length,
  }

  return {
    tracker: { classes: nextClasses },
    history: nextHistory,
    stats: nextStats,
    recorded,
    changed: true,
  }
}

export function upsertSighting(history: readonly HistoryEntry[], sighting: RecordedSighting): HistoryEntry[] {
  const index = history.findIndex((entry) => entry.className === sighting.className)
  if (index === -1) {
    const entry: HistoryEntry = {
      className: sighting.className,
      firstSeenAt: sighting.at,
      lastSeenAt: sighting.at,
      lastScore: sighting.score,
      bestScore: sighting.score,
      count: 1,
      recent: [{ at: sighting.at, score: sighting.score }],
    }
    return [...history, entry]
  }

  const existing = history[index]
  if (!existing) return [...history]

  const recent = [...existing.recent, { at: sighting.at, score: sighting.score }].slice(-HISTORY_RECENT_LIMIT)
  const updated: HistoryEntry = {
    className: existing.className,
    firstSeenAt: existing.firstSeenAt,
    lastSeenAt: sighting.at,
    lastScore: sighting.score,
    bestScore: Math.max(existing.bestScore, sighting.score),
    count: existing.count + 1,
    recent,
  }

  const next = [...history]
  next[index] = updated
  return next
}

export function queryHistory(entries: readonly HistoryEntry[], query: HistoryQuery): HistoryEntry[] {
  const needle = query.search.trim().toLowerCase()

  const filtered = entries.filter((entry) => {
    if (query.category !== 'all' && categoryOf(entry.className) !== query.category) {
      return false
    }
    if (!needle) return true
    const en = objectDisplayName(entry.className, 'en').toLowerCase()
    const id = objectDisplayName(entry.className, 'id').toLowerCase()
    const coco = entry.className.toLowerCase()
    return en.includes(needle) || id.includes(needle) || coco.includes(needle)
  })

  return [...filtered].sort((left, right) => {
    if (query.sort === 'most') {
      if (left.count !== right.count) return right.count - left.count
      return compareNewest(left, right)
    }
    const byTime = compareNewest(left, right)
    if (byTime !== 0) return byTime
    return left.className.localeCompare(right.className)
  })
}

function compareNewest(left: HistoryEntry, right: HistoryEntry): number {
  const leftTime = Date.parse(left.lastSeenAt)
  const rightTime = Date.parse(right.lastSeenAt)
  const leftMissing = Number.isNaN(leftTime)
  const rightMissing = Number.isNaN(rightTime)
  if (leftMissing && rightMissing) return 0
  if (leftMissing) return 1
  if (rightMissing) return -1
  return rightTime - leftTime
}
