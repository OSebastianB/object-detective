import type { Lang } from '../types/object.ts'

export type SpeechPlaybackStatus = 'idle' | 'speaking' | 'paused'

export type SpeechIssue =
  | { kind: 'unsupported'; message: string }
  | { kind: 'no-voice'; message: string }
  | { kind: 'speak-failed'; message: string }

export type SpeechSnapshot = {
  status: SpeechPlaybackStatus
  supported: boolean
  issue: SpeechIssue | null
  sentenceIndex: number
  sentenceCount: number
}

type SpeechListener = (snapshot: SpeechSnapshot) => void

type VoiceLike = {
  lang: string
  localService: boolean
  name: string
}

type SynthesisLike = {
  speaking: boolean
  paused: boolean
  getVoices: () => SpeechSynthesisVoice[]
  speak: (utterance: SpeechSynthesisUtterance) => void
  cancel: () => void
  pause: () => void
  resume: () => void
  addEventListener: (type: 'voiceschanged', listener: () => void) => void
  removeEventListener: (type: 'voiceschanged', listener: () => void) => void
}

const LANG_TAG: Record<Lang, string> = {
  id: 'id-ID',
  en: 'en-US',
}

/** Split narration into speakable sentences. */
export function splitSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  const parts = normalized.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) ?? [normalized]
  return parts.map((part) => part.trim()).filter((part) => part.length > 0)
}

export function speechLangTag(lang: Lang): string {
  return LANG_TAG[lang]
}

function langPrefix(lang: Lang): string {
  return lang === 'id' ? 'id' : 'en'
}

/** Prefer local voices that match the selected language. */
export function pickVoice(voices: readonly VoiceLike[], lang: Lang): VoiceLike | null {
  if (voices.length === 0) return null
  const prefix = langPrefix(lang)
  const matching = voices.filter((voice) => voice.lang.toLowerCase().startsWith(prefix))
  if (matching.length === 0) return null
  const local = matching.find((voice) => voice.localService)
  return local ?? matching[0] ?? null
}

export function noVoiceMessage(lang: Lang): string {
  return lang === 'id'
    ? 'No Indonesian voice is installed on this device. Speech is unavailable until a matching voice is added.'
    : 'No English voice is installed on this device. Speech is unavailable until a matching voice is added.'
}

function unsupportedIssue(): SpeechIssue {
  return {
    kind: 'unsupported',
    message: 'Speech synthesis is not supported in this browser.',
  }
}

function getSynthesis(): SynthesisLike | null {
  if (typeof window === 'undefined') return null
  const synth = window.speechSynthesis
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return null
  return synth
}

let listeners = new Set<SpeechListener>()
let voices: SpeechSynthesisVoice[] = []
let voicesReady = false
let status: SpeechPlaybackStatus = 'idle'
let issue: SpeechIssue | null = null
let sentences: string[] = []
let sentenceIndex = 0
let activeLang: Lang = 'en'
let generation = 0
let cancelExpected = false
let voicesHooked = false

function snapshot(): SpeechSnapshot {
  const supported = getSynthesis() !== null
  return {
    status,
    supported,
    issue: supported ? issue : unsupportedIssue(),
    sentenceIndex,
    sentenceCount: sentences.length,
  }
}

function emit(): void {
  const next = snapshot()
  for (const listener of listeners) listener(next)
}

function ensureVoicesHook(): void {
  const synth = getSynthesis()
  if (!synth || voicesHooked) return
  voicesHooked = true

  const refresh = () => {
    voices = synth.getVoices()
    voicesReady = true
    emit()
  }

  refresh()
  synth.addEventListener('voiceschanged', refresh)
}

function setIssue(next: SpeechIssue | null): void {
  issue = next
}

function clearPlayback(): void {
  sentences = []
  sentenceIndex = 0
  status = 'idle'
}

function speakSentence(index: number, gen: number): void {
  const synth = getSynthesis()
  if (!synth) {
    setIssue(unsupportedIssue())
    status = 'idle'
    emit()
    return
  }

  if (gen !== generation) return
  if (index < 0 || index >= sentences.length) {
    status = 'idle'
    sentenceIndex = 0
    emit()
    return
  }

  const voice = pickVoice(voices, activeLang)
  if (voicesReady && voices.length > 0 && !voice) {
    setIssue({ kind: 'no-voice', message: noVoiceMessage(activeLang) })
    status = 'idle'
    emit()
    return
  }

  sentenceIndex = index
  status = 'speaking'
  setIssue(null)
  emit()

  const utterance = new SpeechSynthesisUtterance(sentences[index])
  utterance.lang = speechLangTag(activeLang)
  if (voice) {
    utterance.voice = voice as SpeechSynthesisVoice
  }

  utterance.onend = () => {
    if (gen !== generation || cancelExpected) return
    const next = index + 1
    if (next < sentences.length) {
      speakSentence(next, gen)
      return
    }
    status = 'idle'
    sentenceIndex = 0
    emit()
  }

  utterance.onerror = () => {
    if (gen !== generation || cancelExpected) return
    setIssue({
      kind: 'speak-failed',
      message: 'Could not play speech. Check device voice settings and try again.',
    })
    status = 'idle'
    emit()
  }

  try {
    cancelExpected = false
    synth.speak(utterance)
  } catch {
    if (gen !== generation) return
    setIssue({
      kind: 'speak-failed',
      message: 'Could not play speech. Check device voice settings and try again.',
    })
    status = 'idle'
    emit()
  }
}

export function getSpeechSnapshot(): SpeechSnapshot {
  ensureVoicesHook()
  return snapshot()
}

export function subscribeSpeech(listener: SpeechListener): () => void {
  ensureVoicesHook()
  listeners.add(listener)
  listener(snapshot())
  return () => {
    listeners.delete(listener)
  }
}

export function refreshSpeechVoices(): SpeechSynthesisVoice[] {
  ensureVoicesHook()
  const synth = getSynthesis()
  if (!synth) return []
  voices = synth.getVoices()
  voicesReady = true
  emit()
  return voices
}

/**
 * Start narration. Must be called directly from a user gesture for the first utterance.
 * Replaces any in-progress speech.
 */
export function speakText(text: string, lang: Lang): SpeechSnapshot {
  ensureVoicesHook()
  const synth = getSynthesis()
  if (!synth) {
    setIssue(unsupportedIssue())
    clearPlayback()
    emit()
    return snapshot()
  }

  const parts = splitSentences(text)
  if (parts.length === 0) {
    stopSpeech()
    return snapshot()
  }

  cancelExpected = true
  generation += 1
  const gen = generation
  synth.cancel()

  activeLang = lang
  sentences = parts
  sentenceIndex = 0
  setIssue(null)

  const available = synth.getVoices()
  if (available.length > 0) {
    voices = available
    voicesReady = true
    if (!pickVoice(voices, lang)) {
      setIssue({ kind: 'no-voice', message: noVoiceMessage(lang) })
      status = 'idle'
      emit()
      return snapshot()
    }
  }

  // Empty voice list: still try utterance.lang (SPEC §6.4).
  speakSentence(0, gen)
  return snapshot()
}

/** Pause by cancelling and keeping the current sentence index for resume. */
export function pauseSpeech(): SpeechSnapshot {
  const synth = getSynthesis()
  if (!synth) {
    setIssue(unsupportedIssue())
    emit()
    return snapshot()
  }
  if (status !== 'speaking') return snapshot()

  cancelExpected = true
  generation += 1
  synth.cancel()
  status = 'paused'
  emit()
  return snapshot()
}

/** Resume from the saved sentence index. Prefer calling from a user gesture. */
export function resumeSpeech(): SpeechSnapshot {
  ensureVoicesHook()
  const synth = getSynthesis()
  if (!synth) {
    setIssue(unsupportedIssue())
    emit()
    return snapshot()
  }
  if (status !== 'paused' || sentences.length === 0) return snapshot()

  generation += 1
  speakSentence(sentenceIndex, generation)
  return snapshot()
}

export function stopSpeech(): SpeechSnapshot {
  const synth = getSynthesis()
  cancelExpected = true
  generation += 1
  if (synth) synth.cancel()
  clearPlayback()
  setIssue(getSynthesis() ? null : unsupportedIssue())
  emit()
  return snapshot()
}

/** Test helper: reset module state between unit tests. */
export function resetAudioServiceForTests(): void {
  listeners = new Set()
  voices = []
  voicesReady = false
  status = 'idle'
  issue = null
  sentences = []
  sentenceIndex = 0
  activeLang = 'en'
  generation = 0
  cancelExpected = false
  voicesHooked = false
}
