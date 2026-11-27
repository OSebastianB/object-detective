import { CATEGORIES, type Category } from '../../data/categories.ts'
import type { HistorySortMode } from '../../services/historyService.ts'

const CATEGORY_OPTIONS: Array<Category | 'all'> = ['all', ...(Object.keys(CATEGORIES) as Category[])]

type HistoryFiltersProps = {
  search: string
  category: Category | 'all'
  sort: HistorySortMode
  onSearchChange: (value: string) => void
  onCategoryChange: (value: Category | 'all') => void
  onSortChange: (value: HistorySortMode) => void
}

export function HistoryFilters({
  search,
  category,
  sort,
  onSearchChange,
  onCategoryChange,
  onSortChange,
}: HistoryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
        <span className="text-muted">Search</span>
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Name in English or Indonesian"
          className="min-h-11 w-full rounded-2xl border border-foreground/15 bg-surface px-4 text-foreground outline-none transition-colors duration-200 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-label="Search history by object name"
        />
      </label>

      <label className="flex w-full flex-col gap-1.5 text-sm sm:w-44">
        <span className="text-muted">Category</span>
        <select
          value={category}
          onChange={(event) => onCategoryChange(event.target.value as Category | 'all')}
          className="min-h-11 w-full rounded-2xl border border-foreground/15 bg-surface px-3 text-foreground outline-none transition-colors duration-200 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-label="Filter by category"
        >
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === 'all' ? 'All categories' : option}
            </option>
          ))}
        </select>
      </label>

      <label className="flex w-full flex-col gap-1.5 text-sm sm:w-44">
        <span className="text-muted">Sort</span>
        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as HistorySortMode)}
          className="min-h-11 w-full rounded-2xl border border-foreground/15 bg-surface px-3 text-foreground outline-none transition-colors duration-200 focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          aria-label="Sort history"
        >
          <option value="newest">Newest</option>
          <option value="most">Most detections</option>
        </select>
      </label>
    </div>
  )
}
