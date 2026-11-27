import { useEffect, useState } from 'react'
import {
  getSpeechSnapshot,
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
  subscribeSpeech,
  type SpeechSnapshot,
} from '../services/audioService.ts'
import type { Lang } from '../types/object.ts'

export type UseSpeechResult = SpeechSnapshot & {
  speak: (text: string, lang: Lang) => void
  pause: () => void
  resume: () => void
  stop: () => void
}

export function useSpeech(): UseSpeechResult {
  const [snapshot, setSnapshot] = useState<SpeechSnapshot>(() => getSpeechSnapshot())

  useEffect(() => {
    const unsubscribe = subscribeSpeech(setSnapshot)
    return () => {
      unsubscribe()
      stopSpeech()
    }
  }, [])

  return {
    ...snapshot,
    speak: (text, lang) => {
      setSnapshot(speakText(text, lang))
    },
    pause: () => {
      setSnapshot(pauseSpeech())
    },
    resume: () => {
      setSnapshot(resumeSpeech())
    },
    stop: () => {
      setSnapshot(stopSpeech())
    },
  }
}
