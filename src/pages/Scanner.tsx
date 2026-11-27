import { useCallback, useEffect, useState } from 'react'
import { CameraScanner } from '../components/CameraScanner/CameraScanner.tsx'
import { SnapshotPreview } from '../components/CameraScanner/SnapshotPreview.tsx'
import type { DetectionSelection } from '../components/DetectionOverlay/DetectionOverlay.tsx'
import { useCamera } from '../hooks/useCamera.ts'
import { useHistoryRecorder } from '../hooks/useHistoryRecorder.ts'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'
import { useObjectDetection } from '../hooks/useObjectDetection.ts'
import { deriveScannerLabel } from '../lib/scannerStatus.ts'
import { checkCameraSupport } from '../services/cameraService.ts'
import { captureSnapshot, type SnapshotResult } from '../services/snapshotService.ts'

export function ScannerPage() {
  const { settings, setConfidence, history, stats, setHistoryAndStats, setStats } = useLocalStorage()
  const camera = useCamera()
  const [sessionActive, setSessionActive] = useState(false)
  const [selected, setSelected] = useState<DetectionSelection | null>(null)
  const [snapshot, setSnapshot] = useState<SnapshotResult | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [captureError, setCaptureError] = useState<string | null>(null)

  const { onInference, noteSessionReady, beginSession } = useHistoryRecorder({
    enabled: sessionActive,
    history,
    stats,
    persist: setHistoryAndStats,
    persistStats: setStats,
  })

  const {
    modelStatus,
    loadPhase,
    slowBackend,
    detections,
    detectionsRef,
    error: modelError,
    retry: retryModel,
    clearDetections,
    bumpGeneration,
  } = useObjectDetection({
    videoRef: camera.videoRef,
    wantModel: sessionActive,
    looping: sessionActive && camera.status === 'live',
    minScore: settings.confidence,
    onInference,
  })

  useEffect(() => {
    if (!sessionActive) return
    if (camera.status !== 'live') return
    if (modelStatus !== 'ready') return
    noteSessionReady()
  }, [sessionActive, camera.status, modelStatus, noteSessionReady])

  const label = deriveScannerLabel(camera.status, modelStatus, detections.length > 0)
  const support = checkCameraSupport()
  const supportWarning = !support.ok && camera.status === 'idle' && !camera.error ? support.error.message : null

  const {
    status: cameraStatus,
    stop: stopCamera,
    start: startCamera,
    pause: pauseCamera,
    resume: resumeCamera,
    switchCamera,
    retry: retryCamera,
  } = camera

  useEffect(() => {
    if (modelStatus !== 'error' || !sessionActive) return
    if (cameraStatus === 'idle' || cameraStatus === 'error') return
    stopCamera()
  }, [modelStatus, sessionActive, cameraStatus, stopCamera])

  const handleStart = useCallback(() => {
    setSessionActive(true)
    setSelected(null)
    setCaptureError(null)
    beginSession()
    clearDetections()
    startCamera()
  }, [beginSession, clearDetections, startCamera])

  const handleStop = useCallback(() => {
    setSessionActive(false)
    setSelected(null)
    setCaptureError(null)
    bumpGeneration()
    clearDetections()
    stopCamera()
  }, [bumpGeneration, clearDetections, stopCamera])

  const handlePause = useCallback(() => {
    bumpGeneration()
    pauseCamera()
  }, [bumpGeneration, pauseCamera])

  const handleResume = useCallback(() => {
    resumeCamera()
  }, [resumeCamera])

  const handleSwitch = useCallback(() => {
    bumpGeneration()
    setSelected(null)
    clearDetections()
    switchCamera()
  }, [bumpGeneration, clearDetections, switchCamera])

  const handleRetryCamera = useCallback(() => {
    setSessionActive(true)
    setSelected(null)
    beginSession()
    clearDetections()
    retryCamera()
  }, [beginSession, clearDetections, retryCamera])

  const handleRetryModel = useCallback(() => {
    setSessionActive(true)
    beginSession()
    retryModel()
    if (cameraStatus === 'idle' || cameraStatus === 'error') {
      startCamera()
    }
  }, [beginSession, cameraStatus, retryModel, startCamera])

  const handleCapture = useCallback(() => {
    const video = camera.videoRef.current
    if (!video || capturing) return
    if (cameraStatus !== 'live' && cameraStatus !== 'paused') return
    if (modelStatus !== 'ready') return

    setCapturing(true)
    setCaptureError(null)

    void captureSnapshot({
      video,
      minScore: settings.confidence,
      mirrored: camera.mirrored,
      lang: settings.lang,
    })
      .then((result) => {
        setSnapshot(result)
      })
      .catch((err: unknown) => {
        const message = err instanceof Error && err.message ? err.message : 'Could not capture a snapshot.'
        setCaptureError(message)
      })
      .finally(() => {
        setCapturing(false)
      })
  }, [
    camera.mirrored,
    camera.videoRef,
    cameraStatus,
    capturing,
    modelStatus,
    settings.confidence,
    settings.lang,
  ])

  const handleCloseSnapshot = useCallback(() => {
    setSnapshot(null)
  }, [])

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-3 py-2 md:gap-4 md:px-4 md:py-6">
      <header className="flex flex-col gap-1 md:gap-1">
        <h1 className="text-xl font-medium tracking-tight md:text-2xl">AI Live Scanner</h1>
        <p className="hidden text-sm text-muted md:block">
          Bounding boxes stay aligned with the camera preview. Capture freezes a frame, runs one inference, then lets
          you download or share a PNG — nothing is uploaded. Confirmed detections are saved locally after three frames.
        </p>
      </header>

      {supportWarning ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="status">
          {supportWarning}
        </p>
      ) : null}

      {captureError ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {captureError}
        </p>
      ) : null}

      <CameraScanner
        videoRef={camera.videoRef}
        detectionsRef={detectionsRef}
        status={camera.status}
        modelStatus={modelStatus}
        loadPhase={loadPhase}
        label={label}
        error={camera.error}
        modelError={modelError}
        releaseReason={camera.releaseReason}
        mirrored={camera.mirrored}
        facingMode={camera.facingMode}
        canSwitch={camera.canSwitch}
        isBusy={camera.isBusy || modelStatus === 'loading' || capturing}
        slowBackend={slowBackend}
        confidence={settings.confidence}
        detections={detections}
        lang={settings.lang}
        selected={selected}
        capturing={capturing}
        onSelect={setSelected}
        onConfidenceChange={setConfidence}
        onStart={handleStart}
        onPause={handlePause}
        onResume={handleResume}
        onStop={handleStop}
        onSwitch={handleSwitch}
        onCapture={handleCapture}
        onRetryCamera={handleRetryCamera}
        onRetryModel={handleRetryModel}
      />

      {snapshot ? <SnapshotPreview snapshot={snapshot} onClose={handleCloseSnapshot} /> : null}
    </main>
  )
}
