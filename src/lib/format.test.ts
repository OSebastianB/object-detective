import { describe, expect, it } from 'vitest'
import { formatClassName, formatScore, formatTimestamp } from './format.ts'

describe('format', () => {
  it('formats class names for display', () => {
    expect(formatClassName('cell phone')).toBe('Cell Phone')
    expect(formatClassName('potted plant')).toBe('Potted Plant')
    expect(formatClassName('hair drier')).toBe('Hair Drier')
    expect(formatClassName('tv')).toBe('TV')
  })

  it('formats a confidence score as a percentage', () => {
    expect(formatScore(0)).toBe('0%')
    expect(formatScore(0.555)).toBe('56%')
    expect(formatScore(1)).toBe('100%')
  })

  it('formats an ISO timestamp in English and keeps invalid input', () => {
    expect(formatTimestamp('2026-11-27T07:51:00.000Z', 'UTC')).toBe('27 Nov 2026, 07:51')
    expect(formatTimestamp('not-a-date')).toBe('not-a-date')
  })
})
