import { describe, expect, it } from 'vitest'
import { allClasses } from './categories.ts'
import { classDisplayName, classNamesCoverage, detectionLabel } from './classNames.ts'

describe('classNames', () => {
  it('covers all 80 COCO classes with ID and EN labels', () => {
    const { missing, count } = classNamesCoverage()
    expect(missing).toEqual([])
    expect(count).toBe(80)
    for (const className of allClasses()) {
      expect(classDisplayName(className, 'en').length).toBeGreaterThan(0)
      expect(classDisplayName(className, 'id').length).toBeGreaterThan(0)
    }
  })

  it('formats a detection label with the selected language', () => {
    expect(detectionLabel('bottle', 0.923, 'en')).toBe('Bottle — 92%')
    expect(detectionLabel('bottle', 0.923, 'id')).toBe('Botol — 92%')
    expect(detectionLabel('cell phone', 0.5, 'id')).toBe('Ponsel — 50%')
  })
})
