import { describe, expect, it } from 'vitest'
import type { HistoryEntry } from '../types/history.ts'
import { selectRecentHistory } from './recentHistory.ts'

function entry(className: HistoryEntry['className'], lastSeenAt: string): HistoryEntry {
  return {
    className,
    firstSeenAt: lastSeenAt,
    lastSeenAt,
    lastScore: 0.5,
    bestScore: 0.8,
    count: 1,
    recent: [{ at: lastSeenAt, score: 0.5 }],
  }
}

describe('selectRecentHistory', () => {
  it('returns the newest entries without changing the input', () => {
    const older = entry('cup', '2026-11-27T13:00:00+07:00')
    const newer = entry('bottle', '2026-11-27T08:00:00.000Z')
    const entries = [older, newer]
    expect(selectRecentHistory(entries)).toEqual([newer, older])
    expect(entries).toEqual([older, newer])
  })

  it('breaks equal timestamps by class name and limits the result', () => {
    const classes = ['book', 'apple', 'chair', 'cup', 'bottle', 'clock', 'bench'] as const
    const entries = classes.map((className, index) =>
      entry(className, index < 2 ? '2026-11-27T08:00:00.000Z' : '2026-11-20T08:00:00.000Z'),
    )
    const recent = selectRecentHistory(entries, 3)
    expect(recent.map((item) => item.className)).toEqual(['apple', 'book', 'bench'])
  })

  it('returns an empty list when there is no history', () => {
    expect(selectRecentHistory([])).toEqual([])
  })
})
