import { describe, expect, it } from 'vitest'
import { modelLoadPhaseLabel } from './modelLoadLabel.ts'

describe('modelLoadPhaseLabel', () => {
  it('returns staged copy without fake percentages', () => {
    expect(modelLoadPhaseLabel('preparing-backend')).toBe('Preparing AI backend…')
    expect(modelLoadPhaseLabel('downloading-model')).toBe('Downloading AI model…')
    expect(modelLoadPhaseLabel('ready')).toBeNull()
    expect(modelLoadPhaseLabel('idle')).toBeNull()
  })
})
