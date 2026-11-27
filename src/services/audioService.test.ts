import { afterEach, describe, expect, it } from 'vitest'
import {
  noVoiceMessage,
  pickVoice,
  resetAudioServiceForTests,
  speechLangTag,
  splitSentences,
} from './audioService.ts'

afterEach(() => {
  resetAudioServiceForTests()
})

describe('audioService helpers', () => {
  it('splits narration into sentences and keeps trailing fragments', () => {
    expect(splitSentences('')).toEqual([])
    expect(splitSentences('  Hello. Next! Wait? End')).toEqual(['Hello.', 'Next!', 'Wait?', 'End'])
    expect(splitSentences('One only')).toEqual(['One only'])
  })

  it('maps language tags and prefers local matching voices', () => {
    expect(speechLangTag('id')).toBe('id-ID')
    expect(speechLangTag('en')).toBe('en-US')

    const voices = [
      { lang: 'en-GB', localService: false, name: 'en-cloud' },
      { lang: 'en-US', localService: true, name: 'en-local' },
      { lang: 'id-ID', localService: false, name: 'id-cloud' },
    ]
    expect(pickVoice(voices, 'en')?.name).toBe('en-local')
    expect(pickVoice(voices, 'id')?.name).toBe('id-cloud')
    expect(pickVoice(voices, 'id')).not.toBeNull()
    expect(pickVoice([{ lang: 'fr-FR', localService: true, name: 'fr' }], 'en')).toBeNull()
    expect(pickVoice([], 'en')).toBeNull()
    expect(noVoiceMessage('id')).toMatch(/Indonesian/i)
    expect(noVoiceMessage('en')).toMatch(/English/i)
  })
})
