import type { HistoryEntry } from '../types/history.ts'

export function selectRecentHistory(entries: readonly HistoryEntry[], limit = 6): HistoryEntry[] {
  return [...entries]
    .sort((left, right) => {
      const leftTime = Date.parse(left.lastSeenAt)
      const rightTime = Date.parse(right.lastSeenAt)
      const leftMissing = Number.isNaN(leftTime)
      const rightMissing = Number.isNaN(rightTime)
      if (leftMissing && rightMissing) return left.className.localeCompare(right.className)
      if (leftMissing) return 1
      if (rightMissing) return -1
      if (leftTime !== rightTime) return rightTime - leftTime
      return left.className.localeCompare(right.className)
    })
    .slice(0, limit)
}
