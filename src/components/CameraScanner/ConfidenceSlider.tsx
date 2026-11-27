import { CONFIDENCE_MAX, CONFIDENCE_MIN, CONFIDENCE_STEP } from '../../lib/confidence.ts'
import { formatScore } from '../../lib/format.ts'

type ConfidenceSliderProps = {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
}

export function ConfidenceSlider({ value, onChange, disabled = false }: ConfidenceSliderProps) {
  return (
    <label className="flex w-full flex-col gap-2 rounded-2xl border border-foreground/10 bg-surface px-4 py-3">
      <span className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-foreground">Confidence</span>
        <span className="tabular-nums text-muted" aria-live="polite">
          {formatScore(value)}
        </span>
      </span>
      <input
        type="range"
        min={CONFIDENCE_MIN}
        max={CONFIDENCE_MAX}
        step={CONFIDENCE_STEP}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label="Detection confidence threshold"
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-foreground/15 accent-accent disabled:cursor-not-allowed disabled:opacity-50"
      />
      <span className="flex justify-between text-xs text-muted">
        <span>{formatScore(CONFIDENCE_MIN)}</span>
        <span>{formatScore(CONFIDENCE_MAX)}</span>
      </span>
    </label>
  )
}
