import { categoryOf } from '../../data/categories.ts'
import { classDisplayName } from '../../data/classNames.ts'
import { formatScore, formatTimestamp } from '../../lib/format.ts'
import type { HistoryEntry } from '../../types/history.ts'
import type { Lang } from '../../types/object.ts'
import { Card } from '../ui/Card.tsx'
import { CategoryIcon } from '../ui/CategoryIcon.tsx'

export function RecentObjects({ entries, lang }: { entries: readonly HistoryEntry[]; lang: Lang }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="recent-heading">
      <h2 id="recent-heading" className="text-lg font-medium">
        Recent objects
      </h2>
      {entries.length === 0 ? (
        <Card>
          <p className="font-medium">No objects yet.</p>
          <p className="mt-1 text-sm text-muted">Detections saved while scanning will show up here.</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {entries.map((entry) => {
            const category = categoryOf(entry.className)
            return (
              <li key={`${entry.className}-${entry.lastSeenAt}`}>
                <Card>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                        <CategoryIcon category={category} size={20} />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-medium">{classDisplayName(entry.className, lang)}</h3>
                        <p className="text-sm text-muted">{category}</p>
                      </div>
                    </div>
                    <p className="shrink-0 text-sm font-medium text-accent">{formatScore(entry.lastScore)}</p>
                  </div>
                  <p className="mt-3 text-sm text-muted">
                    Last seen {formatTimestamp(entry.lastSeenAt)} · Best {formatScore(entry.bestScore)} ·{' '}
                    {entry.count} {entry.count === 1 ? 'time' : 'times'}
                  </p>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
