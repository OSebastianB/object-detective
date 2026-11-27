import { useCallback, useEffect, useState } from 'react'
import { CameraScanner } from '../components/CameraScanner/CameraScanner.tsx'
import { useCamera } from '../hooks/useCamera.ts'
import { useLocalStorage } from '../hooks/useLocalStorage.ts'
import { useObjectDetection } from '../hooks/useObjectDetection.ts'
import { deriveScannerLabel } from '../lib/scannerStatus.ts'
import { checkCameraSupport } from '../services/cameraService.ts'

export function ScannerPage() {
  const { settings, setConfidence } = useLocalStorage()
  const camera = useCamera()
  const [sessionActive, setSessionActive] = useState(false)

  const {
    modelStatus,
    loadPhase,
    slowBackend,
    detections,
    error: modelError,
    retry: retryModel,
    clearDetections,
    bumpGeneration,
  } = useObjectDetection({
    videoRef: camera.videoRef,
    wantModel: sessionActive,
    looping: sessionActive && camera.status === 'live',
    minScore: settings.confidence,
  })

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
    clearDetections()
    startCamera()
  }, [clearDetections, startCamera])

  const handleStop = useCallback(() => {
    setSessionActive(false)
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
    clearDetections()
    switchCamera()
  }, [bumpGeneration, clearDetections, switchCamera])

  const handleRetryCamera = useCallback(() => {
    setSessionActive(true)
    clearDetections()
    retryCamera()
  }, [clearDetections, retryCamera])

  const handleRetryModel = useCallback(() => {
    setSessionActive(true)
    retryModel()
    if (cameraStatus === 'idle' || cameraStatus === 'error') {
      startCamera()
    }
  }, [cameraStatus, retryModel, startCamera])

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 md:py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium tracking-tight">AI Live Scanner</h1>
        <p className="text-sm text-muted">
          Start Scanning loads the camera and COCO-SSD model together. Detection runs on-device after both are ready.
        </p>
      </header>

      {supportWarning ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="status">
          {supportWarning}
        </p>
      ) : null}

      <CameraScanner
        videoRef={camera.videoRef}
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
        isBusy={camera.isBusy || modelStatus === 'loading'}
        slowBackend={slowBackend}
        confidence={settings.confidence}
        detections={detections}
        onConfidenceChange={setConfidence}
        onStart={handleStart}
        onPause={handlePause}
        onResume={handleResume}
        onStop={handleStop}
        onSwitch={handleSwitch}
        onRetryCamera={handleRetryCamera}
        onRetryModel={handleRetryModel}
      />
    </main>
  )
}
