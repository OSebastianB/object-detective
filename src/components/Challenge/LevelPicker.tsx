import { Lock, Trophy } from 'lucide-react'
import {
  CHALLENGE_LEVELS,
  CHALLENGE_UNLOCK_SUCCESSES,
  type ChallengeLevelId,
} from '../../data/challengeData.ts'
import { isLevelUnlocked, successesOnLevel } from '../../services/challengeService.ts'
import type { ChallengeProgress } from '../../types/challenge.ts'
import { Button } from '../ui/Button.tsx'

type LevelPickerProps = {
  progress: ChallengeProgress
  onSelect: (levelId: ChallengeLevelId) => void
  onResetRequest: () => void
}

export function LevelPicker({ progress, onSelect, onResetRequest }: LevelPickerProps) {
  return (
    <section className="flex flex-col gap-4" aria-label="Challenge levels">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Total score</p>
          <p className="mt-1 flex items-center gap-2 text-3xl font-medium tracking-tight text-accent">
            <Trophy aria-hidden="true" size={28} />
            {progress.score}
          </p>
        </div>
        <Button variant="ghost" onClick={onResetRequest} aria-label="Reset challenge progress">
          Reset
        </Button>
      </div>

      <ul className="grid gap-3 sm:grid-cols-3">
        {CHALLENGE_LEVELS.map((level) => {
          const unlocked = isLevelUnlocked(progress, level.id)
          const wins = successesOnLevel(progress, level.id)
          const unlockHint =
            level.id < 3
              ? `${Math.min(wins, CHALLENGE_UNLOCK_SUCCESSES)}/${CHALLENGE_UNLOCK_SUCCESSES} finds to unlock next`
              : `${wins} finds completed`

          return (
            <li key={level.id}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => onSelect(level.id)}
                className={`flex w-full flex-col gap-2 rounded-3xl border p-4 text-left transition-opacity duration-200 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  unlocked
                    ? 'border-foreground/15 bg-surface hover:border-accent/50'
                    : 'cursor-not-allowed border-foreground/10 bg-surface/60 opacity-60'
                }`}
                aria-label={
                  unlocked
                    ? `Play level ${level.id} ${level.name}`
                    : `Level ${level.id} ${level.name} locked`
                }
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted">
                    Level {level.id}
                  </span>
                  {unlocked ? null : <Lock aria-hidden="true" size={16} className="text-muted" />}
                </div>
                <span className="text-xl font-medium tracking-tight">{level.name}</span>
                <span className="text-sm text-muted">
                  {level.timeLimitSec}s · conf ≥ {Math.round(level.minConfidence * 100)}% · {level.basePoints} pts
                </span>
                <span className="text-xs text-muted">{unlockHint}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
