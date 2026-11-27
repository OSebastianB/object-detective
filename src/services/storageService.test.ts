import { describe, expect, it } from 'vitest'
import type { HistoryEntry } from '../types/history.ts'
import {
  STORAGE_KEYS,
  readState,
  writeChallenge,
  writeHistory,
  writeSettings,
  writeStats,
} from './storageService.ts'

class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>()

  get length(): number {
    return this.items.size
  }

  clear(): void {
    this.items.clear()
  }

  getItem(key: string): string | null {
    return this.items.get(key) ?? null
  }

  key(index: number): string | null {
    return [...this.items.keys()][index] ?? null
  }

  removeItem(key: string): void {
    this.items.delete(key)
  }

  setItem(key: string, value: string): void {
    this.items.set(key, value)
  }
}

class QuotaStorage extends MemoryStorage {
  override setItem(): void {
    const error = new Error('quota')
    error.name = 'QuotaExceededError'
    throw error
  }
}

class BlockedStorage extends MemoryStorage {
  override getItem(): string | null {
    throw new Error('private mode')
  }

  override setItem(): void {
    throw new Error('private mode')
  }
}

function entry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  const seenAt = '2026-11-27T08:00:00.000Z'
  return {
    className: 'bottle',
    firstSeenAt: seenAt,
    lastSeenAt: seenAt,
    lastScore: 0.91,
    bestScore: 0.95,
    count: 2,
    recent: [{ at: seenAt, score: 0.91 }],
    ...overrides,
  }
}

describe('storageService', () => {
  it('uses the od:v1 key prefix for every area', () => {
    expect(Object.values(STORAGE_KEYS)).toEqual([
      'od:v1:history',
      'od:v1:stats',
      'od:v1:challenge',
      'od:v1:settings',
    ])
  })

  it('returns defaults when storage is empty', () => {
    expect(readState(new MemoryStorage())).toEqual({
      history: [],
      stats: { sessions: 0, totalDetections: 0 },
      challenge: { score: 0, completed: {}, unlockedLevel: 1 },
      settings: { lang: 'en', confidence: 0.55 },
      issue: null,
    })
  })

  it('round-trips valid history, stats, challenge progress, and settings', () => {
    const storage = new MemoryStorage()
    const history = [entry(), entry({ className: 'cup', count: 1 })]
    const stats = { sessions: 3, totalDetections: 4 }
    const challenge = { score: 120, completed: { bottle: 1 }, unlockedLevel: 2 as const }
    const settings = { lang: 'id' as const, confidence: 0.6 }
    expect(writeHistory(storage, history).ok).toBe(true)
    expect(writeStats(storage, stats).ok).toBe(true)
    expect(writeChallenge(storage, challenge).ok).toBe(true)
    expect(writeSettings(storage, settings).ok).toBe(true)
    expect(readState(storage)).toEqual({ history, stats, challenge, settings, issue: null })
  })

  it('keeps valid history entries and reports corrupt data when one entry is invalid', () => {
    const storage = new MemoryStorage()
    const valid = entry()
    storage.setItem(
      STORAGE_KEYS.history,
      JSON.stringify([valid, { ...valid, className: 'unicorn' }, { ...valid, recent: Array.from({ length: 21 }, () => valid.recent[0]) }]),
    )
    const state = readState(storage)
    expect(state.history).toEqual([valid])
    expect(state.issue).toBe('corrupt')
  })

  it('falls back when JSON or the root shape is unusable', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEYS.history, '{')
    storage.setItem(STORAGE_KEYS.stats, JSON.stringify({ sessions: -1, totalDetections: 2 }))
    storage.setItem(STORAGE_KEYS.challenge, JSON.stringify({ score: 0, completed: {}, unlockedLevel: 4 }))
    storage.setItem(STORAGE_KEYS.settings, JSON.stringify({ lang: 'fr', extra: true }))
    const state = readState(storage)
    expect(state.history).toEqual([])
    expect(state.stats).toEqual({ sessions: 0, totalDetections: 0 })
    expect(state.challenge.unlockedLevel).toBe(1)
    expect(state.settings).toEqual({ lang: 'en', confidence: 0.55 })
    expect(state.issue).toBe('corrupt')
  })

  it('accepts a valid settings object and ignores unknown fields', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEYS.settings, JSON.stringify({ lang: 'id', confidence: 0.9, extra: true }))
    expect(readState(storage).settings).toEqual({ lang: 'id', confidence: 0.9 })
    expect(readState(storage).issue).toBeNull()
  })

  it('defaults missing confidence while keeping a valid language', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEYS.settings, JSON.stringify({ lang: 'en' }))
    expect(readState(storage).settings).toEqual({ lang: 'en', confidence: 0.55 })
  })

  it('rejects settings when confidence is out of range', () => {
    const storage = new MemoryStorage()
    storage.setItem(STORAGE_KEYS.settings, JSON.stringify({ lang: 'en', confidence: 0.2 }))
    expect(readState(storage).settings).toEqual({ lang: 'en', confidence: 0.55 })
    expect(readState(storage).issue).toBe('corrupt')
  })

  it('reports that data is not saved when storage throws, including quota errors', () => {
    expect(readState(new BlockedStorage()).issue).toBe('not-saved')
    expect(readState(new BlockedStorage()).stats).toEqual({ sessions: 0, totalDetections: 0 })
    expect(writeSettings(new QuotaStorage(), { lang: 'en', confidence: 0.55 })).toEqual({
      ok: false,
      issue: 'not-saved',
    })
    expect(writeHistory(new BlockedStorage(), [])).toEqual({ ok: false, issue: 'not-saved' })
  })
})
