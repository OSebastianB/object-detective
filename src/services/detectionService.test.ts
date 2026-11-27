import { describe, expect, it } from 'vitest'
import { modelStatusFromPhase, resolveModelUrl, withDetectionLock } from './detectionService.ts'

describe('resolveModelUrl', () => {
  it('returns trimmed custom URLs and ignores blanks', () => {
    expect(resolveModelUrl(' https://example.test/model.json ')).toBe('https://example.test/model.json')
    expect(resolveModelUrl('')).toBeUndefined()
    expect(resolveModelUrl('   ')).toBeUndefined()
    expect(resolveModelUrl(undefined)).toBeUndefined()
  })
})

describe('modelStatusFromPhase', () => {
  it('maps load phases to UI model status', () => {
    expect(modelStatusFromPhase('idle')).toBe('idle')
    expect(modelStatusFromPhase('preparing-backend')).toBe('loading')
    expect(modelStatusFromPhase('downloading-model')).toBe('loading')
    expect(modelStatusFromPhase('ready')).toBe('ready')
    expect(modelStatusFromPhase('error')).toBe('error')
  })
})

describe('withDetectionLock', () => {
  it('serializes callers through the shared detection lock', async () => {
    const order: number[] = []
    const first = withDetectionLock(async () => {
      order.push(1)
      await new Promise((resolve) => setTimeout(resolve, 30))
      order.push(2)
    })
    const second = withDetectionLock(async () => {
      order.push(3)
    })
    await Promise.all([first, second])
    expect(order).toEqual([1, 2, 3])
  })
})
