import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  canSwitchCamera,
  checkCameraSupport,
  listVideoInputDevices,
  nextCameraRequest,
  openCameraStream,
  playFailedError,
  readFacingMode,
  shouldMirrorPreview,
  stopMediaStream,
  trackEndedError,
  unwrapCameraError,
  type CameraDeviceInfo,
  type CameraErrorInfo,
  type CameraOpenOptions,
  type CameraStatus,
  type FacingMode,
} from '../services/cameraService.ts'

export type CameraReleaseReason = 'hidden' | null

export type UseCameraOptions = {
  /** Called after the camera is released because the tab/screen went to background. */
  onBackgroundRelease?: () => void
}

export interface UseCameraResult {
  status: CameraStatus
  error: CameraErrorInfo | null
  releaseReason: CameraReleaseReason
  videoRef: RefObject<HTMLVideoElement | null>
  facingMode: FacingMode | null
  mirrored: boolean
  devices: CameraDeviceInfo[]
  canSwitch: boolean
  isBusy: boolean
  start: () => void
  pause: () => void
  resume: () => void
  stop: () => void
  switchCamera: () => void
  retry: () => void
}

export function useCamera(options: UseCameraOptions = {}): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const generationRef = useRef(0)
  const startingRef = useRef(false)
  const switchingRef = useRef(false)
  const preferredFacingRef = useRef<FacingMode>('environment')
  const deviceIdRef = useRef<string | null>(null)
  const trackCleanupsRef = useRef<Array<() => void>>([])
  const statusRef = useRef<CameraStatus>('idle')
  const onBackgroundReleaseRef = useRef(options.onBackgroundRelease)

  useEffect(() => {
    onBackgroundReleaseRef.current = options.onBackgroundRelease
  }, [options.onBackgroundRelease])

  const [status, setStatus] = useState<CameraStatus>('idle')
  const [error, setError] = useState<CameraErrorInfo | null>(null)
  const [releaseReason, setReleaseReason] = useState<CameraReleaseReason>(null)
  const [facingMode, setFacingMode] = useState<FacingMode | null>(null)
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([])
  const [isBusy, setIsBusy] = useState(false)

  const updateStatus = useCallback((next: CameraStatus) => {
    statusRef.current = next
    setStatus(next)
  }, [])

  const clearTrackListeners = useCallback(() => {
    for (const cleanup of trackCleanupsRef.current) cleanup()
    trackCleanupsRef.current = []
  }, [])

  const detachStream = useCallback(() => {
    clearTrackListeners()
    const stream = streamRef.current
    streamRef.current = null
    deviceIdRef.current = null
    stopMediaStream(stream)

    const video = videoRef.current
    if (video) {
      video.pause()
      video.srcObject = null
    }
  }, [clearTrackListeners])

  const bumpGeneration = useCallback(() => {
    generationRef.current += 1
    return generationRef.current
  }, [])

  const fail = useCallback(
    (info: CameraErrorInfo) => {
      detachStream()
      startingRef.current = false
      switchingRef.current = false
      setIsBusy(false)
      setFacingMode(null)
      setReleaseReason(null)
      setError(info)
      updateStatus('error')
    },
    [detachStream, updateStatus],
  )

  const bindTrackListeners = useCallback(
    (stream: MediaStream, generation: number) => {
      clearTrackListeners()
      for (const track of stream.getVideoTracks()) {
        const onEnded = () => {
          if (generationRef.current !== generation) return
          if (startingRef.current || switchingRef.current) return
          fail(trackEndedError())
        }
        track.addEventListener('ended', onEnded)
        trackCleanupsRef.current.push(() => track.removeEventListener('ended', onEnded))
      }
    },
    [clearTrackListeners, fail],
  )

  const refreshDevices = useCallback(async () => {
    try {
      const list = await listVideoInputDevices()
      setDevices(list)
      return list
    } catch {
      setDevices([])
      return [] as CameraDeviceInfo[]
    }
  }, [])

  const attachAndPlay = useCallback(
    async (stream: MediaStream, generation: number): Promise<boolean> => {
      if (generationRef.current !== generation) {
        stopMediaStream(stream)
        return false
      }

      const video = videoRef.current
      if (!video) {
        stopMediaStream(stream)
        if (generationRef.current === generation) {
          fail(playFailedError())
        }
        return false
      }

      streamRef.current = stream
      deviceIdRef.current = stream.getVideoTracks()[0]?.getSettings().deviceId ?? null
      const facing = readFacingMode(stream) ?? preferredFacingRef.current
      preferredFacingRef.current = facing
      setFacingMode(facing)
      bindTrackListeners(stream, generation)

      video.srcObject = stream
      video.muted = true
      video.playsInline = true
      video.autoplay = true

      try {
        await video.play()
      } catch {
        if (generationRef.current !== generation) {
          stopMediaStream(stream)
          return false
        }
        fail(playFailedError())
        return false
      }

      if (generationRef.current !== generation) {
        stopMediaStream(stream)
        if (videoRef.current?.srcObject === stream) {
          videoRef.current.srcObject = null
        }
        if (streamRef.current === stream) {
          streamRef.current = null
        }
        return false
      }

      return true
    },
    [bindTrackListeners, fail],
  )

  const openWithOptions = useCallback(
    async (options: CameraOpenOptions, generation: number): Promise<boolean> => {
      setError(null)
      setReleaseReason(null)
      updateStatus('requesting')
      setIsBusy(true)

      let stream: MediaStream
      try {
        stream = await openCameraStream(options)
      } catch (err) {
        if (generationRef.current !== generation) return false
        fail(unwrapCameraError(err))
        return false
      }

      if (generationRef.current !== generation) {
        stopMediaStream(stream)
        return false
      }

      updateStatus('initializing')

      const attached = await attachAndPlay(stream, generation)
      if (!attached) {
        if (generationRef.current === generation && streamRef.current === null) {
          setIsBusy(false)
        }
        return false
      }

      await refreshDevices()

      if (generationRef.current !== generation) {
        detachStream()
        return false
      }

      startingRef.current = false
      switchingRef.current = false
      setIsBusy(false)
      updateStatus('live')
      return true
    },
    [attachAndPlay, detachStream, fail, refreshDevices, updateStatus],
  )

  const beginOpen = useCallback(
    (options: CameraOpenOptions) => {
      const support = checkCameraSupport()
      if (!support.ok) {
        setReleaseReason(null)
        setError(support.error)
        updateStatus('error')
        return
      }

      startingRef.current = true
      detachStream()
      const generation = bumpGeneration()
      void openWithOptions(options, generation).finally(() => {
        if (generationRef.current === generation) {
          startingRef.current = false
        }
      })
    },
    [bumpGeneration, detachStream, openWithOptions, updateStatus],
  )

  const start = useCallback(() => {
    if (startingRef.current || switchingRef.current) return
    const current = statusRef.current
    if (current === 'live' || current === 'paused' || current === 'requesting' || current === 'initializing') {
      return
    }

    beginOpen({ facingMode: preferredFacingRef.current })
  }, [beginOpen])

  const stop = useCallback(() => {
    bumpGeneration()
    startingRef.current = false
    switchingRef.current = false
    detachStream()
    setIsBusy(false)
    setFacingMode(null)
    setError(null)
    setReleaseReason(null)
    updateStatus('idle')
  }, [bumpGeneration, detachStream, updateStatus])

  const pause = useCallback(() => {
    if (statusRef.current !== 'live') return
    const video = videoRef.current
    if (video && !video.paused) {
      video.pause()
    }
    updateStatus('paused')
  }, [updateStatus])

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return
    const video = videoRef.current
    const generation = generationRef.current

    void (async () => {
      if (!video || !streamRef.current) {
        fail(playFailedError())
        return
      }
      try {
        await video.play()
      } catch {
        if (generationRef.current !== generation) return
        fail(playFailedError())
        return
      }
      if (generationRef.current !== generation) return
      updateStatus('live')
    })()
  }, [fail, updateStatus])

  const switchCamera = useCallback(() => {
    if (switchingRef.current || startingRef.current) return
    const current = statusRef.current
    if (current !== 'live' && current !== 'paused') return

    const knownDevices = devices
    if (!canSwitchCamera(knownDevices)) return

    const request = nextCameraRequest(knownDevices, deviceIdRef.current, facingMode ?? preferredFacingRef.current)
    if (!request) return

    switchingRef.current = true
    setIsBusy(true)
    setReleaseReason(null)
    detachStream()
    const generation = bumpGeneration()

    if (request.facingMode) {
      preferredFacingRef.current = request.facingMode
    }

    void openWithOptions(request, generation).finally(() => {
      if (generationRef.current === generation) {
        switchingRef.current = false
      }
    })
  }, [bumpGeneration, detachStream, devices, facingMode, openWithOptions])

  const retry = useCallback(() => {
    bumpGeneration()
    startingRef.current = false
    switchingRef.current = false
    detachStream()
    setIsBusy(false)
    setFacingMode(null)
    setError(null)
    setReleaseReason(null)
    updateStatus('idle')
    beginOpen({ facingMode: preferredFacingRef.current })
  }, [beginOpen, bumpGeneration, detachStream, updateStatus])

  const releaseForBackground = useCallback(() => {
    const current = statusRef.current
    if (current === 'idle' || current === 'error') return

    bumpGeneration()
    startingRef.current = false
    switchingRef.current = false
    detachStream()
    setIsBusy(false)
    setFacingMode(null)
    setError(null)
    setReleaseReason('hidden')
    updateStatus('idle')
    onBackgroundReleaseRef.current?.()
  }, [bumpGeneration, detachStream, updateStatus])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) releaseForBackground()
    }
    const onPageHide = () => {
      releaseForBackground()
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [releaseForBackground])

  useEffect(() => {
    return () => {
      bumpGeneration()
      startingRef.current = false
      switchingRef.current = false
      detachStream()
    }
  }, [bumpGeneration, detachStream])

  const switchEnabled =
    canSwitchCamera(devices) && (status === 'live' || status === 'paused') && !isBusy

  return {
    status,
    error,
    releaseReason,
    videoRef,
    facingMode,
    mirrored: shouldMirrorPreview(facingMode),
    devices,
    canSwitch: switchEnabled,
    isBusy,
    start,
    pause,
    resume,
    stop,
    switchCamera,
    retry,
  }
}
