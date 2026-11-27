import type { CocoClass } from './categories.ts'

export type ChallengeLevelId = 1 | 2 | 3

export type ChallengeLevel = {
  id: ChallengeLevelId
  name: 'Easy' | 'Medium' | 'Hard'
  targets: readonly CocoClass[]
  timeLimitSec: number
  minConfidence: number
  basePoints: number
}

/** Consecutive inferences where the target meets the level confidence. */
export const CHALLENGE_CONFIRM_FRAMES = 3

/** Score bonus per whole second remaining when the target is found. */
export const CHALLENGE_TIME_BONUS_PER_SEC = 2

/** Successful finds required on a level before the next unlocks. */
export const CHALLENGE_UNLOCK_SUCCESSES = 3

export const CHALLENGE_LEVELS: readonly ChallengeLevel[] = [
  {
    id: 1,
    name: 'Easy',
    targets: ['chair', 'bottle', 'cup'],
    timeLimitSec: 60,
    minConfidence: 0.55,
    basePoints: 100,
  },
  {
    id: 2,
    name: 'Medium',
    targets: ['laptop', 'keyboard', 'mouse', 'cell phone', 'book'],
    timeLimitSec: 45,
    minConfidence: 0.6,
    basePoints: 200,
  },
  {
    id: 3,
    name: 'Hard',
    targets: ['remote', 'backpack', 'potted plant', 'clock', 'spoon'],
    timeLimitSec: 30,
    minConfidence: 0.65,
    basePoints: 300,
  },
] as const

export function challengeLevelById(id: ChallengeLevelId): ChallengeLevel {
  const level = CHALLENGE_LEVELS.find((entry) => entry.id === id)
  if (!level) {
    throw new Error(`Unknown challenge level: ${id}`)
  }
  return level
}

export function isChallengeLevelId(value: number): value is ChallengeLevelId {
  return value === 1 || value === 2 || value === 3
}
