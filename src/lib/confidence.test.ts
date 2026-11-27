import { describe, expect, it } from 'vitest'
import { clampConfidence, CONFIDENCE_DEFAULT, isValidConfidence } from './confidence.ts'

describe('isValidConfidence', () => {
  it('accepts the inclusive 0.30–0.90 range', () => {
    expect(isValidConfidence(0.3)).toBe(true)
    expect(isValidConfidence(0.55)).toBe(true)
    expect(isValidConfidence(0.9)).toBe(true)
  })

  it('rejects values outside the range or non-numbers', () => {
    expect(isValidConfidence(0.29)).toBe(false)
    expect(isValidConfidence(0.91)).toBe(false)
    expect(isValidConfidence(Number.NaN)).toBe(false)
    expect(isValidConfidence('0.55')).toBe(false)
  })
})

describe('clampConfidence', () => {
  it('clamps and snaps to 0.05 steps', () => {
    expect(clampConfidence(0.1)).toBe(0.3)
    expect(clampConfidence(1)).toBe(0.9)
    expect(clampConfidence(0.57)).toBe(0.55)
    expect(clampConfidence(0.58)).toBe(0.6)
  })

  it('falls back to the default for non-finite input', () => {
    expect(clampConfidence(Number.NaN)).toBe(CONFIDENCE_DEFAULT)
  })
})
