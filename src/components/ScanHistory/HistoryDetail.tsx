import { categoryOf } from '../../data/categories.ts'
import { classDisplayName } from '../../data/classNames.ts'
import { formatScore, formatTimestamp } from '../../lib/format.ts'
import type { HistoryEntry } from '../../types/history.ts'
import type { Lang } from '../../types/object.ts'
import { Button } from '../ui/Button.tsx'
import { Card } from '../ui/Card.tsx'
import { CategoryIcon } from '../ui/CategoryIcon.tsx'

type HistoryDetailProps = {
  entry: HistoryEntry
  lang: Lang
  onClose: () => void
}

export function HistoryDetail({ entry, lang, onClose }: HistoryDetailProps) {
  const category = categoryOf(entry.className)

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
            <CategoryIcon category={category} size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-sm text-muted">Detail</p>
            <h2 className="mt-1 truncate text-xl font-medium">{classDisplayName(entry.className, lang)}</h2>
            <p className="text-sm text-muted">{category}</p>
          </div>
        </div>
        <Button variant="ghost" onClick={onClose} aria-label="Close history detail">
          Close
        </Button>
      </div>

      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-muted">First seen</dt>
          <dd className="mt-1 text-sm">{formatTimestamp(entry.firstSeenAt)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Last seen</dt>
          <dd className="mt-1 text-sm">{formatTimestamp(entry.lastSeenAt)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Last confidence</dt>
          <dd className="mt-1 text-sm tabular-nums">{formatScore(entry.lastScore)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Best confidence</dt>
          <dd className="mt-1 text-sm tabular-nums text-accent">{formatScore(entry.bestScore)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Detections</dt>
          <dd className="mt-1 text-sm tabular-nums">{entry.count}</dd>
        </div>
      </dl>

      <div className="mt-5">
        <h3 className="text-sm font-medium">Recent sightings</h3>
        {entry.recent.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No sightings stored.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2" aria-label="Recent sightings">
            {[...entry.recent].reverse().map((sighting) => (
              <li
                key={`${sighting.at}-${sighting.score}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-foreground/10 bg-background/50 px-3 py-2 text-sm"
              >
                <span className="text-muted">{formatTimestamp(sighting.at)}</span>
                <span className="tabular-nums">{formatScore(sighting.score)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
