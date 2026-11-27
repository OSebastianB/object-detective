import { useEffect, useRef } from 'react'
import { Button } from '../ui/Button.tsx'

type ClearHistoryDialogProps = {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ClearHistoryDialog({ open, onConfirm, onCancel }: ClearHistoryDialogProps) {
  const confirmRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return
    confirmRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/70 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-history-title"
        aria-describedby="clear-history-desc"
        className="w-full max-w-md rounded-3xl border border-foreground/15 bg-surface p-5 shadow-glow"
      >
        <h2 id="clear-history-title" className="text-lg font-medium">
          Clear scan history?
        </h2>
        <p id="clear-history-desc" className="mt-2 text-sm text-muted">
          This removes all saved detections and session statistics. Find It! progress is kept.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button ref={confirmRef} variant="danger" onClick={onConfirm}>
            Clear history
          </Button>
        </div>
      </div>
    </div>
  )
}
