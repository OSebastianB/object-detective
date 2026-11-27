import { Camera, CameraOff, Pause, Play, RefreshCcw, Square, Aperture } from 'lucide-react'
import type { CameraStatus } from '../../services/cameraService.ts'
import type { ModelStatus } from '../../types/detection.ts'
import { Button } from '../ui/Button.tsx'

type CameraControlsProps = {
  status: CameraStatus
  modelStatus: ModelStatus
  canSwitch: boolean
  isBusy: boolean
  canRetryCamera: boolean
  canRetryModel: boolean
  canCapture: boolean
  capturing: boolean
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onSwitch: () => void
  onCapture: () => void
  onRetryCamera: () => void
  onRetryModel: () => void
}

export function CameraControls({
  status,
  modelStatus,
  canSwitch,
  isBusy,
  canRetryCamera,
  canRetryModel,
  canCapture,
  capturing,
  onStart,
  onPause,
  onResume,
  onStop,
  onSwitch,
  onCapture,
  onRetryCamera,
  onRetryModel,
}: CameraControlsProps) {
  const showStart = status === 'idle' && modelStatus !== 'error'
  const showPause = status === 'live'
  const showResume = status === 'paused'
  const showStop =
    status === 'live' ||
    status === 'paused' ||
    status === 'requesting' ||
    status === 'initializing' ||
    (modelStatus === 'loading' && status !== 'error')
  const showSwitch = status === 'live' || status === 'paused'
  const showCapture = (status === 'live' || status === 'paused') && modelStatus === 'ready'
  const showRetryCamera = status === 'error' && canRetryCamera
  const showRetryModel = modelStatus === 'error' && canRetryModel

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {showStart ? (
        <Button variant="primary" onClick={onStart} disabled={isBusy} aria-label="Start Scanning">
          <Camera aria-hidden="true" size={18} />
          Start Scanning
        </Button>
      ) : null}

      {showPause ? (
        <Button variant="secondary" onClick={onPause} disabled={isBusy} aria-label="Pause camera preview">
          <Pause aria-hidden="true" size={18} />
          Pause
        </Button>
      ) : null}

      {showResume ? (
        <Button variant="primary" onClick={onResume} disabled={isBusy} aria-label="Resume camera preview">
          <Play aria-hidden="true" size={18} />
          Resume
        </Button>
      ) : null}

      {showCapture ? (
        <Button
          variant="secondary"
          onClick={onCapture}
          disabled={!canCapture || isBusy || capturing}
          aria-label="Capture snapshot"
        >
          <Aperture aria-hidden="true" size={18} />
          {capturing ? 'Capturing…' : 'Capture Snapshot'}
        </Button>
      ) : null}

      {showStop ? (
        <Button variant="danger" onClick={onStop} aria-label="Stop camera">
          <Square aria-hidden="true" size={16} />
          Stop Camera
        </Button>
      ) : null}

      {showSwitch ? (
        <Button
          variant="secondary"
          onClick={onSwitch}
          disabled={!canSwitch || isBusy}
          aria-label="Switch camera"
          title={!canSwitch ? 'Only one camera is available' : 'Switch camera'}
        >
          <RefreshCcw aria-hidden="true" size={18} />
          Switch Camera
        </Button>
      ) : null}

      {showRetryCamera ? (
        <Button variant="primary" onClick={onRetryCamera} aria-label="Retry camera">
          <CameraOff aria-hidden="true" size={18} />
          Retry Camera
        </Button>
      ) : null}

      {showRetryModel ? (
        <Button variant="primary" onClick={onRetryModel} aria-label="Retry AI model">
          <RefreshCcw aria-hidden="true" size={18} />
          Retry Model
        </Button>
      ) : null}
    </div>
  )
}
