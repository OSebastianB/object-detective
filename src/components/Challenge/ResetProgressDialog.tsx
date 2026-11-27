import { useEffect, useRef } from 'react'
import { Button } from '../ui/Button.tsx'

type ResetProgressDialogProps = {
  open: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ResetProgressDialog({ open, onConfirm, onCancel }: ResetProgressDialogProps) {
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
        aria-labelledby="reset-challenge-title"
        aria-describedby="reset-challenge-desc"
        className="w-full max-w-md rounded-3xl border border-foreground/15 bg-surface p-5 shadow-glow"
      >
        <h2 id="reset-challenge-title" className="text-lg font-medium">
          Reset Find It! progress?
        </h2>
        <p id="reset-challenge-desc" className="mt-2 text-sm text-muted">
          This clears your challenge score, completed finds, and unlocked levels. Scan history is not affected.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button ref={confirmRef} variant="danger" onClick={onConfirm}>
            Reset progress
          </Button>
        </div>
      </div>
    </div>
  )
}
