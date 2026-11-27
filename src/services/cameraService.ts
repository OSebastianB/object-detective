export type CameraStatus = 'idle' | 'requesting' | 'initializing' | 'live' | 'paused' | 'error'

export type FacingMode = 'user' | 'environment'

export type CameraErrorCode =
  | 'permission-denied'
  | 'not-found'
  | 'not-readable'
  | 'insecure-context'
  | 'unsupported'
  | 'play-failed'
  | 'track-ended'
  | 'unknown'

export interface CameraErrorInfo {
  code: CameraErrorCode
  message: string
  canRetry: boolean
}

export interface CameraDeviceInfo {
  deviceId: string
  label: string
  facingMode?: FacingMode
}

export interface CameraOpenOptions {
  facingMode?: FacingMode
  deviceId?: string
  /** When true, skip the OverconstrainedError fallback to `{ video: true }`. */
  strict?: boolean
}

export type CameraSupport =
  | { ok: true }
  | { ok: false; error: CameraErrorInfo }

const IDEAL_WIDTH = 1280
const IDEAL_HEIGHT = 720

export function checkCameraSupport(): CameraSupport {
  if (typeof window !== 'undefined' && !window.isSecureContext) {
    return {
      ok: false,
      error: {
        code: 'insecure-context',
        message: 'Camera access requires HTTPS or localhost. Open this app over a secure connection.',
        canRetry: false,
      },
    }
  }

  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      error: {
        code: 'unsupported',
        message:
          'This browser cannot access the camera (including some in-app browsers). Open the app in Chrome or Safari.',
        canRetry: false,
      },
    }
  }

  return { ok: true }
}

export function buildVideoConstraints(options: CameraOpenOptions = {}): MediaStreamConstraints {
  const video: MediaTrackConstraints = {
    width: { ideal: IDEAL_WIDTH },
    height: { ideal: IDEAL_HEIGHT },
  }

  if (options.deviceId) {
    video.deviceId = { exact: options.deviceId }
  } else {
    video.facingMode = { ideal: options.facingMode ?? 'environment' }
  }

  return { audio: false, video }
}

export function relaxedVideoConstraints(): MediaStreamConstraints {
  return { audio: false, video: true }
}

export function mapCameraError(error: unknown): CameraErrorInfo {
  if (isDomException(error)) {
    switch (error.name) {
      case 'NotAllowedError':
      case 'SecurityError':
        return {
          code: 'permission-denied',
          message:
            'Camera permission was denied. Enable camera access in your browser settings, then tap Retry.',
          canRetry: true,
        }
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        return {
          code: 'not-found',
          message: 'No camera was found on this device.',
          canRetry: true,
        }
      case 'NotReadableError':
      case 'TrackStartError':
        return {
          code: 'not-readable',
          message: 'The camera is in use by another app. Close that app, then tap Retry.',
          canRetry: true,
        }
      case 'OverconstrainedError':
      case 'ConstraintNotSatisfiedError':
        return {
          code: 'not-found',
          message: 'No camera matched the requested settings. Tap Retry to try again.',
          canRetry: true,
        }
      default:
        break
    }
  }

  return {
    code: 'unknown',
    message: 'Something went wrong with the camera. Tap Retry to try again.',
    canRetry: true,
  }
}

export function playFailedError(): CameraErrorInfo {
  return {
    code: 'play-failed',
    message: 'The camera stream could not start playback. Tap Retry to try again.',
    canRetry: true,
  }
}

export function trackEndedError(): CameraErrorInfo {
  return {
    code: 'track-ended',
    message: 'The camera disconnected. Tap Start Scanning to try again.',
    canRetry: true,
  }
}

export async function openCameraStream(options: CameraOpenOptions = {}): Promise<MediaStream> {
  const support = checkCameraSupport()
  if (!support.ok) {
    throw Object.assign(new Error(support.error.message), { cameraError: support.error })
  }

  const mediaDevices = navigator.mediaDevices
  const preferred = buildVideoConstraints(options)

  try {
    return await mediaDevices.getUserMedia(preferred)
  } catch (error) {
    if (!options.strict && isOverconstrainedError(error)) {
      try {
        return await mediaDevices.getUserMedia(relaxedVideoConstraints())
      } catch (relaxedError) {
        throw Object.assign(relaxedError instanceof Error ? relaxedError : new Error('Camera failed'), {
          cameraError: mapCameraError(relaxedError),
        })
      }
    }

    const info = 'cameraError' in (error as object) ? undefined : mapCameraError(error)
    throw Object.assign(error instanceof Error ? error : new Error('Camera failed'), {
      cameraError: info ?? mapCameraError(error),
    })
  }
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return
  for (const track of stream.getTracks()) {
    track.stop()
  }
}

export function readFacingMode(stream: MediaStream | null | undefined): FacingMode | null {
  if (!stream) return null
  const track = stream.getVideoTracks()[0]
  if (!track) return null
  const facing = track.getSettings().facingMode
  if (facing === 'user' || facing === 'environment') return facing
  return null
}

export function shouldMirrorPreview(facingMode: FacingMode | null): boolean {
  return facingMode === 'user'
}

export async function listVideoInputDevices(): Promise<CameraDeviceInfo[]> {
  const support = checkCameraSupport()
  if (!support.ok || !navigator.mediaDevices.enumerateDevices) return []

  const devices = await navigator.mediaDevices.enumerateDevices()
  return devices
    .filter((device) => device.kind === 'videoinput')
    .map((device) => ({
      deviceId: device.deviceId,
      label: device.label || 'Camera',
      facingMode: inferFacingFromLabel(device.label),
    }))
}

export function canSwitchCamera(devices: readonly CameraDeviceInfo[]): boolean {
  return devices.length > 1
}

export function nextCameraRequest(
  devices: readonly CameraDeviceInfo[],
  currentDeviceId: string | null,
  currentFacing: FacingMode | null,
): CameraOpenOptions | null {
  if (devices.length <= 1) return null

  if (currentDeviceId) {
    const index = devices.findIndex((device) => device.deviceId === currentDeviceId)
    if (index >= 0) {
      const next = devices[(index + 1) % devices.length]
      if (next && next.deviceId !== currentDeviceId) {
        return { deviceId: next.deviceId, strict: true }
      }
    }
  }

  const opposite: FacingMode = currentFacing === 'user' ? 'environment' : 'user'
  const match = devices.find((device) => device.facingMode === opposite)
  if (match) {
    return { deviceId: match.deviceId, facingMode: opposite, strict: true }
  }

  const fallback = devices.find((device) => device.deviceId !== currentDeviceId) ?? devices[0]
  if (!fallback || fallback.deviceId === currentDeviceId) {
    return { facingMode: opposite, strict: true }
  }

  return { deviceId: fallback.deviceId, facingMode: opposite, strict: true }
}

export function unwrapCameraError(error: unknown): CameraErrorInfo {
  if (isRecord(error) && isCameraErrorInfo(error.cameraError)) {
    return error.cameraError
  }
  return mapCameraError(error)
}

function inferFacingFromLabel(label: string): FacingMode | undefined {
  const lower = label.toLowerCase()
  if (/\b(front|user|face)\b/.test(lower)) return 'user'
  if (/\b(back|rear|environment|world)\b/.test(lower)) return 'environment'
  return undefined
}

function isOverconstrainedError(error: unknown): boolean {
  return isDomException(error) && (error.name === 'OverconstrainedError' || error.name === 'ConstraintNotSatisfiedError')
}

function isDomException(error: unknown): error is DOMException {
  return typeof DOMException !== 'undefined'
    ? error instanceof DOMException
    : isRecord(error) && typeof error.name === 'string' && typeof error.message === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCameraErrorInfo(value: unknown): value is CameraErrorInfo {
  if (!isRecord(value)) return false
  return (
    typeof value.code === 'string' &&
    typeof value.message === 'string' &&
    typeof value.canRetry === 'boolean'
  )
}
