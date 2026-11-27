import { useEffect, useState } from 'react'
import { clampConfidence } from '../lib/confidence.ts'
import { emptyState, readState, strongerIssue, writeSettings } from '../services/storageService.ts'
import type { StoredState } from '../services/storageService.ts'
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

function persistSettings(settings: Settings): void {
  const storage = browserStorage()
  const result = storage ? writeSettings(storage, settings) : { ok: false as const, issue: 'not-saved' as const }
  writeIssue = result.ok ? null : 'not-saved'
  window.dispatchEvent(new Event(STORAGE_SYNC_EVENT))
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

  return { ...state, setLang, setConfidence }
}
