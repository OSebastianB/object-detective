import { CATEGORIES, type Category } from '../../data/categories.ts'
import { classDisplayName } from '../../data/classNames.ts'
import type { Lang } from '../../types/object.ts'
import { CategoryIcon } from '../ui/CategoryIcon.tsx'

const CATEGORY_ORDER = Object.keys(CATEGORIES) as Category[]

type ClassCatalogProps = {
  lang: Lang
}

/** All 80 COCO classes grouped by category (SPEC §6.8 / §11). */
export function ClassCatalog({ lang }: ClassCatalogProps) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted" aria-live="polite">
        80 pretrained classes from the COCO dataset. Names follow your ID/EN setting.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {CATEGORY_ORDER.map((category) => (
          <section
            key={category}
            className="rounded-2xl border border-foreground/10 bg-surface p-4"
            aria-labelledby={`about-cat-${category}`}
          >
            <h3
              id={`about-cat-${category}`}
              className="flex min-w-0 items-center gap-2 text-sm font-medium tracking-wide"
            >
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                <CategoryIcon category={category} size={18} />
              </span>
              <span className="min-w-0 truncate">
                {category}
                <span className="ml-2 text-muted">({CATEGORIES[category].length})</span>
              </span>
            </h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES[category].map((className) => (
                <li
                  key={className}
                  className="rounded-xl border border-foreground/10 px-2.5 py-1 text-xs text-muted"
                >
                  <span className="text-foreground">{classDisplayName(className, lang)}</span>
                  {lang === 'id' ? (
                    <span className="ml-1 opacity-70">/{className}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
