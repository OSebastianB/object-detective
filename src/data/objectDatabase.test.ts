import { describe, expect, it } from 'vitest'
import { allClasses } from './categories.ts'
import {
  FULL_CONTENT_CLASSES,
  buildNarration,
  getObjectInfo,
  isFullContentClass,
  listCuratedFunFacts,
  objectDataReport,
  objectDisplayName,
} from './objectDatabase.ts'

describe('objectDatabase', () => {
  it('covers all 80 classes with ID/EN names and full copy for the 20 curated classes', () => {
    const report = objectDataReport()
    expect(report.classCount).toBe(80)
    expect(report.missingNames).toEqual([])
    expect(report.missingFullFields).toEqual([])
    expect(report.unexpectedFullOnlyKeys).toEqual([])
    expect(report.unknownKeys).toEqual([])
    expect(FULL_CONTENT_CLASSES).toHaveLength(20)
  })

  it('returns curated ObjectInfo for full classes and generic fallback otherwise', () => {
    const bottle = getObjectInfo('bottle')
    expect(bottle.isGeneric).toBe(false)
    expect(bottle.category).toBe('Kitchen')
    expect(bottle.funFact?.en.length).toBeGreaterThan(0)
    expect(bottle.description.id.length).toBeGreaterThan(0)

    const car = getObjectInfo('car')
    expect(car.isGeneric).toBe(true)
    expect(car.category).toBe('Vehicle')
    expect(car.funFact).toBeUndefined()
    expect(car.description.en).toContain('Vehicle')
    expect(car.uses.id).toContain('Informasi generik')
  })

  it('keeps person copy identity-agnostic and exposes bilingual display names', () => {
    const person = getObjectInfo('person')
    const blob = `${person.description.en} ${person.uses.en} ${person.funFact?.en ?? ''}`.toLowerCase()
    expect(blob).not.toMatch(/\b(male|female|boy|girl|age|emotion|identity|recognize face)\b/)
    expect(objectDisplayName('cell phone', 'en')).toBe('Cell Phone')
    expect(objectDisplayName('cell phone', 'id')).toBe('Ponsel')
    expect(isFullContentClass('backpack')).toBe(true)
    expect(isFullContentClass('car')).toBe(false)
  })

  it('builds narration from name, description, and optional fun fact', () => {
    const bottle = getObjectInfo('bottle')
    const spoken = buildNarration(bottle, 'en')
    expect(spoken.startsWith(bottle.name.en)).toBe(true)
    expect(spoken).toContain(bottle.description.en)
    expect(spoken).toContain(bottle.funFact?.en ?? '')
    expect(spoken).not.toContain(bottle.uses.en)

    const car = getObjectInfo('car')
    const genericSpoken = buildNarration(car, 'id')
    expect(genericSpoken).toContain(car.name.id)
    expect(genericSpoken).toContain(car.description.id)
    expect(genericSpoken.includes(car.uses.id)).toBe(false)
  })

  it('lists 20 curated fun facts and resolves every class without throwing', () => {
    const facts = listCuratedFunFacts()
    expect(facts).toHaveLength(20)
    for (const className of allClasses()) {
      expect(getObjectInfo(className).name.en.length).toBeGreaterThan(0)
    }
  })
})
