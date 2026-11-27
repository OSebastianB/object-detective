import { categoryOf } from '../../data/categories.ts'
import { classDisplayName } from '../../data/classNames.ts'
import { formatScore, formatTimestamp } from '../../lib/format.ts'
import type { HistoryEntry } from '../../types/history.ts'
import type { Lang } from '../../types/object.ts'
import { Card } from '../ui/Card.tsx'

type HistoryCardProps = {
  entry: HistoryEntry
  lang: Lang
  selected: boolean
  onSelect: () => void
}

export function HistoryCard({ entry, lang, selected, onSelect }: HistoryCardProps) {
  return (
    <Card>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`flex w-full flex-col gap-3 rounded-xl text-left transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          selected ? 'ring-1 ring-accent/50' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-medium">{classDisplayName(entry.className, lang)}</h3>
            <p className="text-sm text-muted">{categoryOf(entry.className)}</p>
          </div>
          <p className="shrink-0 text-sm font-medium text-accent">{formatScore(entry.lastScore)}</p>
        </div>
        <p className="text-sm text-muted">
          Last seen {formatTimestamp(entry.lastSeenAt)} · Best {formatScore(entry.bestScore)} · {entry.count}{' '}
          {entry.count === 1 ? 'time' : 'times'}
        </p>
      </button>
    </Card>
  )
}
