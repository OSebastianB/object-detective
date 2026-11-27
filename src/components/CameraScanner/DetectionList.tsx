import { classDisplayName } from '../../data/classNames.ts'
import { categoryOf } from '../../data/categories.ts'
import { formatScore } from '../../lib/format.ts'
import type { Detection } from '../../types/detection.ts'
import type { Lang } from '../../types/object.ts'
import type { DetectionSelection } from '../DetectionOverlay/DetectionOverlay.tsx'

type DetectionListProps = {
  detections: readonly Detection[]
  active: boolean
  lang: Lang
  selected: DetectionSelection | null
  onSelect: (selection: DetectionSelection | null) => void
}

function isSelected(item: Detection, selected: DetectionSelection | null): boolean {
  return selected !== null && selected.className === item.className
}

export function DetectionList({ detections, active, lang, selected, onSelect }: DetectionListProps) {
  if (!active) return null

  return (
    <section
      className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3"
      aria-live="polite"
      aria-label="Detection results"
    >
      <h2 className="text-sm font-medium text-foreground">Detected objects</h2>
      <p className="mt-1 text-xs text-muted">Tap a box or a row to select it. Selection keeps the class and score.</p>

      {selected ? (
        <div className="mt-3 rounded-xl border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
          <p className="font-medium text-foreground">
            {classDisplayName(selected.className, lang)} · {formatScore(selected.score)}
          </p>
          <p className="mt-0.5 text-xs text-muted">{categoryOf(selected.className)} · frozen selection</p>
        </div>
      ) : null}

      {detections.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No objects above the confidence threshold.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {detections.map((item, index) => {
            const selectedRow = isSelected(item, selected)
            return (
              <li key={`${item.className}-${index}-${item.bbox.join(',')}`}>
                <button
                  type="button"
                  className={`flex w-full min-h-11 items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    selectedRow
                      ? 'border-accent/50 bg-accent/15 text-foreground'
                      : 'border-foreground/10 bg-background/60 text-foreground hover:border-foreground/25'
                  }`}
                  aria-pressed={selectedRow}
                  onClick={() => {
                    if (selectedRow) onSelect(null)
                    else onSelect({ className: item.className, score: item.score })
                  }}
                >
                  <span className="font-medium">{classDisplayName(item.className, lang)}</span>
                  <span className="tabular-nums text-muted">{formatScore(item.score)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
