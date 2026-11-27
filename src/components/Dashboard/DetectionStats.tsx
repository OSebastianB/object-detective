import type { Stats } from '../../types/history.ts'
import { Card } from '../ui/Card.tsx'

export function DetectionStats({ stats }: { stats: Stats }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="text-lg font-medium">
        Activity
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card>
          <p className="text-sm text-muted">Total detections</p>
          <p className="mt-2 text-3xl font-medium tabular-nums">{stats.totalDetections.toLocaleString('en-US')}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">Sessions</p>
          <p className="mt-2 text-3xl font-medium tabular-nums">{stats.sessions.toLocaleString('en-US')}</p>
        </Card>
      </div>
    </section>
  )
}
