import { useMemo, useState } from 'react'
import { ClearHistoryDialog } from '../components/ScanHistory/ClearHistoryDialog.tsx'
import { HistoryCard } from '../components/ScanHistory/HistoryCard.tsx'
import { HistoryDetail } from '../components/ScanHistory/HistoryDetail.tsx'
import { HistoryFilters } from '../components/ScanHistory/HistoryFilters.tsx'
import { Button } from '../components/ui/Button.tsx'
import { Card } from '../components/ui/Card.tsx'
import type { Category } from '../data/categories.ts'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'
import { queryHistory, type HistorySortMode } from '../services/historyService.ts'
import type { CocoClass } from '../types/detection.ts'

export function HistoryPage() {
  const { history, stats, settings, clearHistoryAndStats } = useLocalStorage()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [sort, setSort] = useState<HistorySortMode>('newest')
  const [selectedClass, setSelectedClass] = useState<CocoClass | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const filtered = useMemo(
    () =>
      queryHistory(history, {
        search,
        category,
        sort,
        lang: settings.lang,
      }),
    [history, search, category, sort, settings.lang],
  )

  const selected = selectedClass ? (history.find((entry) => entry.className === selectedClass) ?? null) : null

  const handleClear = () => {
    clearHistoryAndStats()
    setSelectedClass(null)
    setConfirmClear(false)
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex max-w-xl flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight">Scan History</h1>
          <p className="text-sm text-muted">
            Objects confirmed across three consecutive inferences. Data stays on this device.
          </p>
          <p className="text-sm text-muted" aria-live="polite">
            {stats.totalDetections.toLocaleString('en-US')} detections · {stats.sessions.toLocaleString('en-US')}{' '}
            sessions · {history.length.toLocaleString('en-US')} classes
          </p>
        </div>
        <Button
          variant="danger"
          onClick={() => setConfirmClear(true)}
          disabled={history.length === 0 && stats.sessions === 0 && stats.totalDetections === 0}
          aria-label="Clear scan history"
        >
          Clear history
        </Button>
      </header>

      <HistoryFilters
        search={search}
        category={category}
        sort={sort}
        onSearchChange={setSearch}
        onCategoryChange={setCategory}
        onSortChange={setSort}
      />

      {selected ? (
        <HistoryDetail
          entry={selected}
          lang={settings.lang}
          onClose={() => setSelectedClass(null)}
        />
      ) : null}

      {history.length === 0 ? (
        <Card>
          <p className="font-medium">No scan history yet.</p>
          <p className="mt-1 text-sm text-muted">
            Start scanning and hold an object in view for a moment. Confirmed detections will appear here.
          </p>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <p className="font-medium">No matching objects.</p>
          <p className="mt-1 text-sm text-muted">Try another search term or category.</p>
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((entry) => (
            <li key={entry.className}>
              <HistoryCard
                entry={entry}
                lang={settings.lang}
                selected={selectedClass === entry.className}
                onSelect={() =>
                  setSelectedClass((current) => (current === entry.className ? null : entry.className))
                }
              />
            </li>
          ))}
        </ul>
      )}

      <ClearHistoryDialog
        open={confirmClear}
        onCancel={() => setConfirmClear(false)}
        onConfirm={handleClear}
      />
    </main>
  )
}
