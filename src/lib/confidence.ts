export const CONFIDENCE_MIN = 0.3
export const CONFIDENCE_MAX = 0.9
export const CONFIDENCE_DEFAULT = 0.55
export const CONFIDENCE_STEP = 0.05

export function isValidConfidence(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= CONFIDENCE_MIN && value <= CONFIDENCE_MAX
}

export function clampConfidence(value: number): number {
  if (!Number.isFinite(value)) return CONFIDENCE_DEFAULT
  const clamped = Math.min(CONFIDENCE_MAX, Math.max(CONFIDENCE_MIN, value))
  const steps = Math.round(clamped / CONFIDENCE_STEP)
  return Number((steps * CONFIDENCE_STEP).toFixed(2))
}
