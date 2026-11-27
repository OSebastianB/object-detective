import { isCocoClass } from '../data/categories.ts'
import { CONFIDENCE_DEFAULT, isValidConfidence } from '../lib/confidence.ts'
import type { ChallengeProgress } from '../types/challenge.ts'
import type { HistoryEntry, HistorySighting, Stats } from '../types/history.ts'
import type { Settings } from '../types/object.ts'

export const STORAGE_KEYS = {
  history: 'od:v1:history',
  stats: 'od:v1:stats',
  challenge: 'od:v1:challenge',
  settings: 'od:v1:settings',
} as const

export type StorageIssue = 'not-saved' | 'corrupt'

export interface StoredState {
  history: HistoryEntry[]
  stats: Stats
  challenge: ChallengeProgress
  settings: Settings
  issue: StorageIssue | null
}

export type WriteResult = { ok: true } | { ok: false; issue: 'not-saved' }

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/

interface Parsed<T> {
  data: T
  issue: StorageIssue | null
}

export function emptyState(issue: StorageIssue | null = null): StoredState {
  return {
    history: [],
    stats: { sessions: 0, totalDetections: 0 },
    challenge: { score: 0, completed: {}, unlockedLevel: 1 },
    settings: { lang: 'en', confidence: CONFIDENCE_DEFAULT },
    issue,
  }
}

export function strongerIssue(left: StorageIssue | null, right: StorageIssue | null): StorageIssue | null {
  if (left === 'not-saved' || right === 'not-saved') return 'not-saved'
  if (left === 'corrupt' || right === 'corrupt') return 'corrupt'
  return null
}

export function readState(storage: Storage): StoredState {
  const history = readJson(storage, STORAGE_KEYS.history, parseHistory, () => [])
  const stats = readJson(storage, STORAGE_KEYS.stats, parseStats, () => ({ sessions: 0, totalDetections: 0 }))
  const challenge = readJson(storage, STORAGE_KEYS.challenge, parseChallenge, () => ({
    score: 0,
    completed: {},
    unlockedLevel: 1 as const,
  }))
  const settings = readJson(storage, STORAGE_KEYS.settings, parseSettings, () => ({
    lang: 'en' as const,
    confidence: CONFIDENCE_DEFAULT,
  }))
  return {
    history: history.data,
    stats: stats.data,
    challenge: challenge.data,
    settings: settings.data,
    issue: [history.issue, stats.issue, challenge.issue, settings.issue].reduce(strongerIssue, null),
  }
}

export function writeHistory(storage: Storage, history: readonly HistoryEntry[]): WriteResult {
  return writeJson(storage, STORAGE_KEYS.history, history)
}

export function writeStats(storage: Storage, stats: Stats): WriteResult {
  return writeJson(storage, STORAGE_KEYS.stats, stats)
}

export function writeChallenge(storage: Storage, challenge: ChallengeProgress): WriteResult {
  return writeJson(storage, STORAGE_KEYS.challenge, challenge)
}

export function writeSettings(storage: Storage, settings: Settings): WriteResult {
  return writeJson(storage, STORAGE_KEYS.settings, settings)
}

function readJson<T>(
  storage: Storage,
  key: string,
  parse: (value: unknown) => { data: T; corrupt: boolean } | null,
  fallback: () => T,
): Parsed<T> {
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch {
    return { data: fallback(), issue: 'not-saved' }
  }
  if (raw === null) return { data: fallback(), issue: null }
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return { data: fallback(), issue: 'corrupt' }
  }
  const parsed = parse(value)
  if (!parsed) return { data: fallback(), issue: 'corrupt' }
  return { data: parsed.data, issue: parsed.corrupt ? 'corrupt' : null }
}

function writeJson(storage: Storage, key: string, value: unknown): WriteResult {
  try {
    storage.setItem(key, JSON.stringify(value))
    return { ok: true }
  } catch {
    // QuotaExceededError covers a full disk and Safari private mode.
    return { ok: false, issue: 'not-saved' }
  }
}

function parseHistory(value: unknown): { data: HistoryEntry[]; corrupt: boolean } | null {
  if (!Array.isArray(value)) return null
  const entries: HistoryEntry[] = []
  let corrupt = false
  for (const item of value) {
    const entry = parseHistoryEntry(item)
    if (!entry) {
      corrupt = true
      continue
    }
    entries.push(entry)
  }
  return { data: entries, corrupt }
}

function parseHistoryEntry(value: unknown): HistoryEntry | null {
  if (!isRecord(value)) return null
  if (typeof value.className !== 'string' || !isCocoClass(value.className)) return null
  if (!isIsoTime(value.firstSeenAt) || !isIsoTime(value.lastSeenAt)) return null
  if (!isScore(value.lastScore) || !isScore(value.bestScore)) return null
  if (!isCount(value.count)) return null
  const recent = parseRecent(value.recent)
  if (!recent) return null
  return {
    className: value.className,
    firstSeenAt: value.firstSeenAt,
    lastSeenAt: value.lastSeenAt,
    lastScore: value.lastScore,
    bestScore: value.bestScore,
    count: value.count,
    recent,
  }
}

function parseRecent(value: unknown): HistorySighting[] | null {
  if (!Array.isArray(value) || value.length > 20) return null
  const sightings: HistorySighting[] = []
  for (const item of value) {
    if (!isRecord(item) || !isIsoTime(item.at) || !isScore(item.score)) return null
    sightings.push({ at: item.at, score: item.score })
  }
  return sightings
}

function parseStats(value: unknown): { data: Stats; corrupt: boolean } | null {
  if (!isRecord(value) || !isCount(value.sessions) || !isCount(value.totalDetections)) return null
  return {
    data: { sessions: value.sessions, totalDetections: value.totalDetections },
    corrupt: false,
  }
}

function parseChallenge(value: unknown): { data: ChallengeProgress; corrupt: boolean } | null {
  if (!isRecord(value)) return null
  if (typeof value.score !== 'number' || !Number.isFinite(value.score) || value.score < 0) return null
  if (value.unlockedLevel !== 1 && value.unlockedLevel !== 2 && value.unlockedLevel !== 3) return null
  if (!isRecord(value.completed)) return null
  const completed: Record<string, number> = {}
  for (const [key, count] of Object.entries(value.completed)) {
    if (key.length === 0 || !isCount(count)) return null
    completed[key] = count
  }
  return {
    data: { score: value.score, completed, unlockedLevel: value.unlockedLevel },
    corrupt: false,
  }
}

function parseSettings(value: unknown): { data: Settings; corrupt: boolean } | null {
  if (!isRecord(value)) return null
  if (value.lang !== 'en' && value.lang !== 'id') return null
  if (!('confidence' in value)) {
    return { data: { lang: value.lang, confidence: CONFIDENCE_DEFAULT }, corrupt: false }
  }
  if (!isValidConfidence(value.confidence)) return null
  return { data: { lang: value.lang, confidence: value.confidence }, corrupt: false }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isIsoTime(value: unknown): value is string {
  return typeof value === 'string' && ISO_TIME.test(value) && Number.isFinite(Date.parse(value))
}

function isScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}
