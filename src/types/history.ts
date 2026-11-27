import type { CocoClass } from '../data/categories.ts'

export interface HistorySighting {
  at: string
  score: number
}

export interface HistoryEntry {
  className: CocoClass
  firstSeenAt: string
  lastSeenAt: string
  lastScore: number
  bestScore: number
  count: number
  recent: HistorySighting[]
}

export interface Stats {
  sessions: number
  totalDetections: number
}
