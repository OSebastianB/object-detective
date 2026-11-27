import {
  CHALLENGE_CONFIRM_FRAMES,
  CHALLENGE_LEVELS,
  CHALLENGE_TIME_BONUS_PER_SEC,
  CHALLENGE_UNLOCK_SUCCESSES,
  challengeLevelById,
  type ChallengeLevel,
  type ChallengeLevelId,
} from '../data/challengeData.ts'
import type { CocoClass } from '../data/categories.ts'
import { objectDisplayName } from '../data/objectDatabase.ts'
import type { ChallengeProgress } from '../types/challenge.ts'
import type { Detection } from '../types/detection.ts'
import type { Lang } from '../types/object.ts'

export type TargetTracker = {
  streak: number
}

export type ProcessTargetResult = {
  tracker: TargetTracker
  /** True once on the frame that reaches CHALLENGE_CONFIRM_FRAMES. */
  confirmed: boolean
}

export type ApplySuccessResult = {
  progress: ChallengeProgress
  scoreEarned: number
  unlockedLevel: ChallengeLevelId
}

export function emptyChallengeProgress(): ChallengeProgress {
  return { score: 0, completed: {}, unlockedLevel: 1 }
}

export function createTargetTracker(): TargetTracker {
  return { streak: 0 }
}

/** Whole seconds remaining from a millisecond countdown (never negative). */
export function remainingSeconds(remainingMs: number): number {
  if (!Number.isFinite(remainingMs) || remainingMs <= 0) return 0
  return Math.ceil(remainingMs / 1000)
}

/** mm:ss for the challenge HUD. */
export function formatChallengeClock(remainingMs: number): string {
  const total = remainingSeconds(remainingMs)
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function computeRoundScore(basePoints: number, remainingSec: number): number {
  const safeBase = Number.isFinite(basePoints) && basePoints > 0 ? basePoints : 0
  const safeRemaining = Number.isFinite(remainingSec) && remainingSec > 0 ? Math.floor(remainingSec) : 0
  return safeBase + safeRemaining * CHALLENGE_TIME_BONUS_PER_SEC
}

export function challengePrompt(className: CocoClass, lang: Lang = 'en'): string {
  return `Find a ${objectDisplayName(className, lang)}`
}

/**
 * Count successful finds attributed to a level (sum of completed counts for that level's targets).
 */
export function successesOnLevel(progress: ChallengeProgress, levelId: ChallengeLevelId): number {
  const level = challengeLevelById(levelId)
  let total = 0
  for (const target of level.targets) {
    total += progress.completed[target] ?? 0
  }
  return total
}

export function isLevelUnlocked(progress: ChallengeProgress, levelId: ChallengeLevelId): boolean {
  return levelId <= progress.unlockedLevel
}

export function unlockedLevelAfter(progress: ChallengeProgress): ChallengeLevelId {
  let unlocked: ChallengeLevelId = 1
  for (const level of CHALLENGE_LEVELS) {
    if (level.id === 1) {
      unlocked = 1
      continue
    }
    const previous = challengeLevelById((level.id - 1) as ChallengeLevelId)
    if (successesOnLevel(progress, previous.id) >= CHALLENGE_UNLOCK_SUCCESSES) {
      unlocked = level.id
    } else {
      break
    }
  }
  return unlocked
}

/**
 * Pick a target that is not the same as `lastTarget` when alternatives exist.
 * `rng` returns a float in [0, 1).
 */
export function pickTarget(
  level: ChallengeLevel,
  lastTarget: CocoClass | null,
  rng: () => number = Math.random,
): CocoClass {
  const pool =
    lastTarget && level.targets.length > 1
      ? level.targets.filter((target) => target !== lastTarget)
      : [...level.targets]

  if (pool.length === 0) {
    return level.targets[0]!
  }

  const roll = rng()
  const clamped = Number.isFinite(roll) ? Math.min(Math.max(roll, 0), 0.999999) : 0
  const index = Math.floor(clamped * pool.length)
  return pool[index]!
}

/**
 * Collapse detections to whether the target class is present at/above minConfidence.
 * Detections are assumed already filtered by the loop threshold, but we re-check.
 */
export function targetPresent(
  detections: readonly Detection[],
  target: CocoClass,
  minConfidence: number,
): boolean {
  for (const detection of detections) {
    if (detection.className === target && detection.score >= minConfidence) {
      return true
    }
  }
  return false
}

export function processTargetFrame(
  tracker: TargetTracker,
  detections: readonly Detection[],
  target: CocoClass,
  minConfidence: number,
): ProcessTargetResult {
  if (!targetPresent(detections, target, minConfidence)) {
    return { tracker: { streak: 0 }, confirmed: false }
  }

  const streak = tracker.streak + 1
  const confirmed = streak === CHALLENGE_CONFIRM_FRAMES
  return {
    tracker: { streak: confirmed ? 0 : streak },
    confirmed,
  }
}

/**
 * Apply one successful find. Idempotent callers must guard; this always awards once per call.
 * Unlocks the next level when the previous level reaches CHALLENGE_UNLOCK_SUCCESSES finds.
 */
export function applySuccess(
  progress: ChallengeProgress,
  levelId: ChallengeLevelId,
  className: CocoClass,
  remainingSec: number,
): ApplySuccessResult {
  const level = challengeLevelById(levelId)
  if (!level.targets.includes(className)) {
    throw new Error(`"${className}" is not a target on level ${levelId}`)
  }

  const scoreEarned = computeRoundScore(level.basePoints, remainingSec)
  const completed = {
    ...progress.completed,
    [className]: (progress.completed[className] ?? 0) + 1,
  }
  const next: ChallengeProgress = {
    score: progress.score + scoreEarned,
    completed,
    unlockedLevel: progress.unlockedLevel,
  }
  next.unlockedLevel = Math.max(progress.unlockedLevel, unlockedLevelAfter(next)) as ChallengeLevelId

  return {
    progress: next,
    scoreEarned,
    unlockedLevel: next.unlockedLevel,
  }
}

export function resetChallengeProgress(): ChallengeProgress {
  return emptyChallengeProgress()
}
