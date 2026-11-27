import { useEffect, useState } from 'react'
import { emptyState, readState, strongerIssue, writeSettings } from '../services/storageService.ts'
import type { StoredState } from '../services/storageService.ts'
import type { Lang } from '../types/object.ts'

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
    const storage = browserStorage()
    const result = storage ? writeSettings(storage, { lang }) : { ok: false as const, issue: 'not-saved' as const }
    writeIssue = result.ok ? null : 'not-saved'
    window.dispatchEvent(new Event(STORAGE_SYNC_EVENT))
  }

  return { ...state, setLang }
}
