import { PartyPopper } from 'lucide-react'
import { Button } from '../ui/Button.tsx'

type SuccessBannerProps = {
  targetLabel: string
  scoreEarned: number
  totalScore: number
  onNext: () => void
  onQuit: () => void
}

export function SuccessBanner({
  targetLabel,
  scoreEarned,
  totalScore,
  onNext,
  onQuit,
}: SuccessBannerProps) {
  return (
    <div
      className="animate-challenge-success rounded-3xl border border-accent/40 bg-accent/10 p-5 shadow-glow motion-reduce:animate-none"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <PartyPopper aria-hidden="true" className="mt-0.5 text-accent" size={28} />
        <div className="flex-1">
          <p className="text-lg font-medium tracking-tight text-accent">Found it!</p>
          <p className="mt-1 text-sm text-foreground">
            You spotted {targetLabel}. +{scoreEarned} points this round.
          </p>
          <p className="mt-1 text-sm text-muted">Total score: {totalScore}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="primary" onClick={onNext} aria-label="Next challenge target">
          Next
        </Button>
        <Button variant="secondary" onClick={onQuit} aria-label="Quit to level select">
          Quit
        </Button>
      </div>
    </div>
  )
}
