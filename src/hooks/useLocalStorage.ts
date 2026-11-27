import { useEffect, useState } from 'react'
import { clampConfidence } from '../lib/confidence.ts'
import {
  emptyState,
  readState,
  strongerIssue,
  writeChallenge,
  writeHistory,
  writeSettings,
  writeStats,
} from '../services/storageService.ts'
import type { StoredState, WriteResult } from '../services/storageService.ts'
import type { ChallengeProgress } from '../types/challenge.ts'
import type { HistoryEntry, Stats } from '../types/history.ts'
import type { Lang, Settings } from '../types/object.ts'

const STORAGE_SYNC_EVENT = 'od-storage-sync'

let writeIssue: 'not-saved' | null = null

function browserStorage(): Storage | null {
  try {
    return localStorage
  } catch {
    return null
  }
}

function loadState(): StoredState {
  const storage = browserStorage()
  if (!storage) return emptyState('not-saved')
  const state = readState(storage)
  return { ...state, issue: strongerIssue(state.issue, writeIssue) }
}

function currentSettings(): Settings {
  return loadState().settings
}

function applyWrite(result: WriteResult): void {
  writeIssue = result.ok ? null : 'not-saved'
  window.dispatchEvent(new Event(STORAGE_SYNC_EVENT))
}

function persistSettings(settings: Settings): void {
  const storage = browserStorage()
  const result = storage ? writeSettings(storage, settings) : { ok: false as const, issue: 'not-saved' as const }
  applyWrite(result)
}

function persistStats(stats: Stats): void {
  const storage = browserStorage()
  const result = storage ? writeStats(storage, stats) : { ok: false as const, issue: 'not-saved' as const }
  applyWrite(result)
}

function persistChallenge(challenge: ChallengeProgress): void {
  const storage = browserStorage()
  const result = storage
    ? writeChallenge(storage, challenge)
    : { ok: false as const, issue: 'not-saved' as const }
  applyWrite(result)
}

export function useLocalStorage() {
  const [state, setState] = useState(loadState)

  useEffect(() => {
    const sync = () => setState(loadState())
    window.addEventListener('storage', sync)
    window.addEventListener(STORAGE_SYNC_EVENT, sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(STORAGE_SYNC_EVENT, sync)
    }
  }, [])

  const setLang = (lang: Lang) => {
    persistSettings({ ...currentSettings(), lang })
  }

  const setConfidence = (confidence: number) => {
    persistSettings({ ...currentSettings(), confidence: clampConfidence(confidence) })
  }

  const setHistoryAndStats = (history: readonly HistoryEntry[], stats: Stats) => {
    const storage = browserStorage()
    if (!storage) {
      applyWrite({ ok: false, issue: 'not-saved' })
      return
    }
    const historyResult = writeHistory(storage, history)
    const statsResult = writeStats(storage, stats)
    const ok = historyResult.ok && statsResult.ok
    applyWrite(ok ? { ok: true } : { ok: false, issue: 'not-saved' })
  }

  const setStats = (stats: Stats) => {
    persistStats(stats)
  }

  const clearHistoryAndStats = () => {
    setHistoryAndStats([], { sessions: 0, totalDetections: 0 })
  }

  const setChallenge = (challenge: ChallengeProgress) => {
    persistChallenge(challenge)
  }

  return {
    ...state,
    setLang,
    setConfidence,
    setHistoryAndStats,
    setStats,
    clearHistoryAndStats,
    setChallenge,
  }
}
