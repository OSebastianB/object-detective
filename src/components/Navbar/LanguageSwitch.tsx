import { useLocalStorage } from '../../hooks/useLocalStorage.ts'
import type { Lang } from '../../types/object.ts'

const LANGUAGES: readonly Lang[] = ['en', 'id']

export function LanguageSwitch() {
  const { settings, setLang } = useLocalStorage()

  return (
    <div role="group" aria-label="Object language" className="flex shrink-0 rounded-2xl border border-foreground/10 bg-surface p-1">
      {LANGUAGES.map((lang) => {
        const selected = settings.lang === lang
        return (
          <button
            key={lang}
            type="button"
            aria-pressed={selected}
            onClick={() => setLang(lang)}
            className={`min-h-11 min-w-11 rounded-xl px-3 text-sm font-medium transition-colors duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              selected ? 'bg-accent text-background shadow-glow' : 'text-muted hover:text-foreground'
            }`}
          >
            {lang.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
