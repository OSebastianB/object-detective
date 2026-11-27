import { CameraScanner } from '../components/CameraScanner/CameraScanner.tsx'
import { useCamera } from '../hooks/useCamera.ts'
import { deriveScannerLabel } from '../lib/scannerStatus.ts'
import { checkCameraSupport } from '../services/cameraService.ts'

export function ScannerPage() {
  const camera = useCamera()
  const label = deriveScannerLabel(camera.status, 'idle')
  const support = checkCameraSupport()
  const supportWarning = !support.ok && camera.status === 'idle' && !camera.error ? support.error.message : null

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 md:py-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-medium tracking-tight">AI Live Scanner</h1>
        <p className="text-sm text-muted">
          Start the camera when you are ready. Object detection will be added in a later phase.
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
        label={label}
        error={camera.error}
        releaseReason={camera.releaseReason}
        mirrored={camera.mirrored}
        facingMode={camera.facingMode}
        canSwitch={camera.canSwitch}
        isBusy={camera.isBusy}
        onStart={camera.start}
        onPause={camera.pause}
        onResume={camera.resume}
        onStop={camera.stop}
        onSwitch={camera.switchCamera}
        onRetry={camera.retry}
      />
    </main>
  )
}
