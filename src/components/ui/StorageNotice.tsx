import { useLocalStorage } from '../../hooks/useLocalStorage.ts'

export function StorageNotice() {
  const { issue } = useLocalStorage()
  const message =
    issue === 'corrupt'
      ? 'Saved data could not be read, so the defaults are shown.'
      : issue === 'not-saved'
        ? "Data isn't saved in this browser. The app will keep working."
        : null

  return (
    <div className="mx-auto w-full max-w-5xl px-4" role="status" aria-live="polite">
      {message ? (
        <p
          className={`mt-4 rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-sm ${
            issue === 'not-saved' ? 'text-danger' : 'text-foreground'
          }`}
        >
          {message}
        </p>
      ) : null}
    </div>
  )
}
