import { describe, expect, it } from 'vitest'
import {
  buildVideoConstraints,
  canSwitchCamera,
  mapCameraError,
  nextCameraRequest,
  relaxedVideoConstraints,
  shouldMirrorPreview,
  type CameraDeviceInfo,
} from './cameraService.ts'

function domError(name: string, message = name): DOMException {
  return new DOMException(message, name)
}

describe('mapCameraError', () => {
  it('maps permission and security errors', () => {
    expect(mapCameraError(domError('NotAllowedError')).code).toBe('permission-denied')
    expect(mapCameraError(domError('SecurityError')).code).toBe('permission-denied')
    expect(mapCameraError(domError('NotAllowedError')).canRetry).toBe(true)
  })

  it('maps missing and busy camera errors', () => {
    expect(mapCameraError(domError('NotFoundError')).code).toBe('not-found')
    expect(mapCameraError(domError('NotReadableError')).code).toBe('not-readable')
    expect(mapCameraError(domError('OverconstrainedError')).code).toBe('not-found')
  })

  it('maps unknown errors to a retryable generic message', () => {
    const mapped = mapCameraError(new Error('boom'))
    expect(mapped.code).toBe('unknown')
    expect(mapped.canRetry).toBe(true)
    expect(mapped.message.length).toBeGreaterThan(0)
  })
})

describe('buildVideoConstraints', () => {
  it('prefers environment facing mode by default', () => {
    expect(buildVideoConstraints()).toEqual({
      audio: false,
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: { ideal: 'environment' },
      },
    })
  })

  it('uses exact deviceId when provided', () => {
    expect(buildVideoConstraints({ deviceId: 'cam-2', facingMode: 'user' })).toEqual({
      audio: false,
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        deviceId: { exact: 'cam-2' },
      },
    })
  })

  it('provides a relaxed fallback constraint', () => {
    expect(relaxedVideoConstraints()).toEqual({ audio: false, video: true })
  })
})

describe('shouldMirrorPreview', () => {
  it('mirrors only the user-facing camera', () => {
    expect(shouldMirrorPreview('user')).toBe(true)
    expect(shouldMirrorPreview('environment')).toBe(false)
    expect(shouldMirrorPreview(null)).toBe(false)
  })
})

describe('canSwitchCamera and nextCameraRequest', () => {
  const devices: CameraDeviceInfo[] = [
    { deviceId: 'back', label: 'Back Camera', facingMode: 'environment' },
    { deviceId: 'front', label: 'Front Camera', facingMode: 'user' },
  ]

  it('disables switching with a single device', () => {
    expect(canSwitchCamera([{ deviceId: 'only', label: 'Camera' }])).toBe(false)
    expect(nextCameraRequest([{ deviceId: 'only', label: 'Camera' }], 'only', 'environment')).toBeNull()
  })

  it('cycles to the next device id', () => {
    expect(canSwitchCamera(devices)).toBe(true)
    expect(nextCameraRequest(devices, 'back', 'environment')).toEqual({
      deviceId: 'front',
      strict: true,
    })
    expect(nextCameraRequest(devices, 'front', 'user')).toEqual({
      deviceId: 'back',
      strict: true,
    })
  })

  it('falls back to opposite facing when current device is unknown', () => {
    expect(nextCameraRequest(devices, null, 'environment')).toEqual({
      deviceId: 'front',
      facingMode: 'user',
      strict: true,
    })
  })
})
