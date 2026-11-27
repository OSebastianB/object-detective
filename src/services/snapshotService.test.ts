import { afterEach, describe, expect, it, vi } from 'vitest'
import { canShareSnapshotFile, snapshotFileName } from './snapshotService.ts'

describe('snapshotFileName', () => {
  it('formats local time as object-detective-YYYYMMDD-HHmmss.png', () => {
    const date = new Date(2026, 10, 27, 9, 5, 7) // months are 0-based
    expect(snapshotFileName(date)).toBe('object-detective-20261127-090507.png')
  })
})

describe('canShareSnapshotFile', () => {
  const original = navigator.canShare

  afterEach(() => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: original,
    })
  })

  it('returns false when canShare is missing', () => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined })
    const file = new File([new Uint8Array([1])], 'x.png', { type: 'image/png' })
    expect(canShareSnapshotFile(file)).toBe(false)
  })

  it('delegates to navigator.canShare for files', () => {
    const canShare = vi.fn().mockReturnValue(true)
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: canShare })
    const file = new File([new Uint8Array([1])], 'x.png', { type: 'image/png' })
    expect(canShareSnapshotFile(file)).toBe(true)
    expect(canShare).toHaveBeenCalledWith({ files: [file] })
  })

  it('returns false when canShare throws', () => {
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: () => {
        throw new Error('unsupported')
      },
    })
    const file = new File([new Uint8Array([1])], 'x.png', { type: 'image/png' })
    expect(canShareSnapshotFile(file)).toBe(false)
  })
})
