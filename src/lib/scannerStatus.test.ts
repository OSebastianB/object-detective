import { describe, expect, it } from 'vitest'
import { deriveScannerLabel } from './scannerStatus.ts'

describe('deriveScannerLabel', () => {
  it('maps camera-only phase states', () => {
    expect(deriveScannerLabel('idle')).toBe('Idle')
    expect(deriveScannerLabel('requesting')).toBe('Camera Initializing')
    expect(deriveScannerLabel('initializing')).toBe('Camera Initializing')
    expect(deriveScannerLabel('live')).toBe('Camera Ready')
    expect(deriveScannerLabel('paused')).toBe('Paused')
    expect(deriveScannerLabel('error')).toBe('Error')
  })

  it('prefers combined camera and model labels when model is ready', () => {
    expect(deriveScannerLabel('live', 'ready')).toBe('Scanning')
    expect(deriveScannerLabel('live', 'ready', true)).toBe('Object Detected')
    expect(deriveScannerLabel('idle', 'ready')).toBe('AI Ready')
    expect(deriveScannerLabel('live', 'loading')).toBe('AI Model Loading')
  })
})
