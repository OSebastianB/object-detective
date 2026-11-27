import { formatClassName, formatScore } from '../../lib/format.ts'
import type { Detection } from '../../types/detection.ts'

type DetectionListProps = {
  detections: readonly Detection[]
  active: boolean
}

export function DetectionList({ detections, active }: DetectionListProps) {
  if (!active) return null

  return (
    <section
      className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3"
      aria-live="polite"
      aria-label="Detection results"
    >
      <h2 className="text-sm font-medium text-foreground">Detected objects</h2>
      <p className="mt-1 text-xs text-muted">Temporary text list — bounding boxes come in a later phase.</p>
      {detections.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No objects above the confidence threshold.</p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {detections.map((item, index) => (
            <li
              key={`${item.className}-${index}-${item.bbox.join(',')}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-foreground/10 bg-background/60 px-3 py-2 text-sm"
            >
              <span className="font-medium text-foreground">{formatClassName(item.className)}</span>
              <span className="tabular-nums text-muted">{formatScore(item.score)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
