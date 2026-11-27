import { describe, expect, it } from 'vitest'
import {
  CHALLENGE_CONFIRM_FRAMES,
  CHALLENGE_LEVELS,
  CHALLENGE_TIME_BONUS_PER_SEC,
  CHALLENGE_UNLOCK_SUCCESSES,
  challengeLevelById,
} from '../data/challengeData.ts'
import type { Detection } from '../types/detection.ts'
import type { ChallengeProgress } from '../types/challenge.ts'
import {
  applySuccess,
  challengePrompt,
  computeRoundScore,
  createTargetTracker,
  emptyChallengeProgress,
  formatChallengeClock,
  isLevelUnlocked,
  pickTarget,
  processTargetFrame,
  remainingSeconds,
  resetChallengeProgress,
  successesOnLevel,
  targetPresent,
  unlockedLevelAfter,
} from './challengeService.ts'

function det(className: Detection['className'], score: number): Detection {
  return { className, score, bbox: [0, 0, 10, 10] }
}

describe('challengeData', () => {
  it('defines three levels with the SPEC targets, times, confidence, and base points', () => {
    expect(CHALLENGE_LEVELS).toHaveLength(3)
    expect(challengeLevelById(1)).toMatchObject({
      targets: ['chair', 'bottle', 'cup'],
      timeLimitSec: 60,
      minConfidence: 0.55,
      basePoints: 100,
    })
    expect(challengeLevelById(2)).toMatchObject({
      targets: ['laptop', 'keyboard', 'mouse', 'cell phone', 'book'],
      timeLimitSec: 45,
      minConfidence: 0.6,
      basePoints: 200,
    })
    expect(challengeLevelById(3)).toMatchObject({
      targets: ['remote', 'backpack', 'potted plant', 'clock', 'spoon'],
      timeLimitSec: 30,
      minConfidence: 0.65,
      basePoints: 300,
    })
  })
})

describe('computeRoundScore', () => {
  it('adds base points plus remaining seconds times the time bonus', () => {
    expect(computeRoundScore(100, 12)).toBe(100 + 12 * CHALLENGE_TIME_BONUS_PER_SEC)
    expect(computeRoundScore(300, 0)).toBe(300)
    expect(computeRoundScore(200, -5)).toBe(200)
  })
})

describe('remainingSeconds / formatChallengeClock', () => {
  it('ceils milliseconds to whole seconds and formats mm:ss', () => {
    expect(remainingSeconds(60_000)).toBe(60)
    expect(remainingSeconds(1)).toBe(1)
    expect(remainingSeconds(0)).toBe(0)
    expect(formatChallengeClock(60_000)).toBe('01:00')
    expect(formatChallengeClock(45_500)).toBe('00:46')
    expect(formatChallengeClock(0)).toBe('00:00')
  })
})

describe('pickTarget', () => {
  it('never repeats the last target when other options exist', () => {
    const level = challengeLevelById(1)
    for (let i = 0; i < 20; i++) {
      const picked = pickTarget(level, 'bottle', () => i / 20)
      expect(picked).not.toBe('bottle')
      expect(level.targets).toContain(picked)
    }
  })

  it('can return the only target when the pool has one class', () => {
    const level = { ...challengeLevelById(1), targets: ['cup'] as const }
    expect(pickTarget(level, 'cup', () => 0.9)).toBe('cup')
  })
})

describe('processTargetFrame', () => {
  it(`confirms after ${CHALLENGE_CONFIRM_FRAMES} consecutive matching inferences`, () => {
    let tracker = createTargetTracker()
    const frames = [
      [det('bottle', 0.7)],
      [det('bottle', 0.8)],
      [det('bottle', 0.9)],
    ]

    const results = frames.map((frame) => {
      const result = processTargetFrame(tracker, frame, 'bottle', 0.55)
      tracker = result.tracker
      return result.confirmed
    })

    expect(results).toEqual([false, false, true])
  })

  it('resets the streak when the target is missing or below confidence', () => {
    let tracker = createTargetTracker()
    tracker = processTargetFrame(tracker, [det('bottle', 0.9)], 'bottle', 0.55).tracker
    tracker = processTargetFrame(tracker, [det('bottle', 0.9)], 'bottle', 0.55).tracker
    expect(tracker.streak).toBe(2)

    tracker = processTargetFrame(tracker, [det('cup', 0.9)], 'bottle', 0.55).tracker
    expect(tracker.streak).toBe(0)

    tracker = processTargetFrame(tracker, [det('bottle', 0.4)], 'bottle', 0.55).tracker
    expect(tracker.streak).toBe(0)
  })
})

describe('targetPresent', () => {
  it('requires the target class at or above min confidence', () => {
    expect(targetPresent([det('bottle', 0.54)], 'bottle', 0.55)).toBe(false)
    expect(targetPresent([det('bottle', 0.55)], 'bottle', 0.55)).toBe(true)
    expect(targetPresent([det('cup', 0.99)], 'bottle', 0.55)).toBe(false)
  })
})

describe('unlock and applySuccess', () => {
  it(`unlocks the next level after ${CHALLENGE_UNLOCK_SUCCESSES} successes on the previous level`, () => {
    let progress = emptyChallengeProgress()
    expect(isLevelUnlocked(progress, 1)).toBe(true)
    expect(isLevelUnlocked(progress, 2)).toBe(false)

    progress = applySuccess(progress, 1, 'bottle', 10).progress
    progress = applySuccess(progress, 1, 'chair', 8).progress
    expect(progress.unlockedLevel).toBe(1)
    expect(successesOnLevel(progress, 1)).toBe(2)

    progress = applySuccess(progress, 1, 'cup', 5).progress
    expect(progress.unlockedLevel).toBe(2)
    expect(unlockedLevelAfter(progress)).toBe(2)
    expect(isLevelUnlocked(progress, 2)).toBe(true)
    expect(isLevelUnlocked(progress, 3)).toBe(false)
  })

  it('awards score once per call and increments completed counts', () => {
    const progress = emptyChallengeProgress()
    const result = applySuccess(progress, 1, 'bottle', 12)
    expect(result.scoreEarned).toBe(100 + 12 * CHALLENGE_TIME_BONUS_PER_SEC)
    expect(result.progress.score).toBe(result.scoreEarned)
    expect(result.progress.completed.bottle).toBe(1)
  })

  it('unlocks hard after three medium successes', () => {
    let progress: ChallengeProgress = {
      score: 0,
      completed: { bottle: 3 },
      unlockedLevel: 2,
    }
    progress = applySuccess(progress, 2, 'laptop', 4).progress
    progress = applySuccess(progress, 2, 'book', 3).progress
    progress = applySuccess(progress, 2, 'mouse', 2).progress
    expect(progress.unlockedLevel).toBe(3)
  })
})

describe('challengePrompt / reset', () => {
  it('builds an English find prompt and resets progress', () => {
    expect(challengePrompt('bottle', 'en')).toBe('Find a Bottle')
    expect(challengePrompt('cell phone', 'en')).toMatch(/^Find a /)
    expect(resetChallengeProgress()).toEqual(emptyChallengeProgress())
  })
})
