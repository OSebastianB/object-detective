import { describe, expect, it } from 'vitest'
import { createAsyncLock } from './asyncLock.ts'

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

describe('createAsyncLock', () => {
  it('runs tasks one at a time in FIFO order', async () => {
    const lock = createAsyncLock()
    const order: number[] = []

    const first = lock.run(async () => {
      order.push(1)
      await delay(40)
      order.push(2)
      return 'a'
    })
    const second = lock.run(async () => {
      order.push(3)
      order.push(4)
      return 'b'
    })

    await expect(Promise.all([first, second])).resolves.toEqual(['a', 'b'])
    expect(order).toEqual([1, 2, 3, 4])
  })

  it('continues the queue after a rejected task', async () => {
    const lock = createAsyncLock()
    const order: string[] = []

    const failing = lock.run(async () => {
      order.push('fail-start')
      throw new Error('boom')
    })
    const next = lock.run(async () => {
      order.push('next')
      return 1
    })

    await expect(failing).rejects.toThrow('boom')
    await expect(next).resolves.toBe(1)
    expect(order).toEqual(['fail-start', 'next'])
  })
})
