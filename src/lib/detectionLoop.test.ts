import { describe, expect, it } from 'vitest'
import {
  canRunDetectionFrame,
  MIN_INFERENCE_INTERVAL_MS,
  nextInferenceDelayMs,
  shouldAcceptDetectionGeneration,
} from './detectionLoop.ts'

describe('nextInferenceDelayMs', () => {
  it('waits the remainder of the 100ms floor after a fast inference', () => {
    expect(nextInferenceDelayMs(40, 1040, 1000)).toBe(60)
  })

  it('does not add extra delay when inference already exceeded the floor', () => {
    expect(nextInferenceDelayMs(180, 1180, 1000)).toBe(0)
    expect(nextInferenceDelayMs(MIN_INFERENCE_INTERVAL_MS, 1100, 1000)).toBe(0)
  })
})

describe('canRunDetectionFrame', () => {
  it('requires a ready, sized, playing frame and a visible tab', () => {
    expect(canRunDetectionFrame({ readyState: 2, videoWidth: 640, paused: false }, true)).toBe(true)
    expect(canRunDetectionFrame({ readyState: 1, videoWidth: 640, paused: false }, true)).toBe(false)
    expect(canRunDetectionFrame({ readyState: 2, videoWidth: 0, paused: false }, true)).toBe(false)
    expect(canRunDetectionFrame({ readyState: 2, videoWidth: 640, paused: true }, true)).toBe(false)
    expect(canRunDetectionFrame({ readyState: 2, videoWidth: 640, paused: false }, false)).toBe(false)
  })
})

describe('shouldAcceptDetectionGeneration', () => {
  it('accepts only the current generation token', () => {
    expect(shouldAcceptDetectionGeneration(3, 3)).toBe(true)
    expect(shouldAcceptDetectionGeneration(4, 3)).toBe(false)
  })
})
