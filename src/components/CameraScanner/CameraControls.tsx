import { Camera, CameraOff, Pause, Play, RefreshCcw, Square } from 'lucide-react'
import type { CameraStatus } from '../../services/cameraService.ts'
import { Button } from '../ui/Button.tsx'

type CameraControlsProps = {
  status: CameraStatus
  canSwitch: boolean
  isBusy: boolean
  canRetry: boolean
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onSwitch: () => void
  onRetry: () => void
}

export function CameraControls({
  status,
  canSwitch,
  isBusy,
  canRetry,
  onStart,
  onPause,
  onResume,
  onStop,
  onSwitch,
  onRetry,
}: CameraControlsProps) {
  const showStart = status === 'idle'
  const showPause = status === 'live'
  const showResume = status === 'paused'
  const showStop = status === 'live' || status === 'paused' || status === 'requesting' || status === 'initializing'
  const showSwitch = status === 'live' || status === 'paused'
  const showRetry = status === 'error' && canRetry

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

      {showRetry ? (
        <Button variant="primary" onClick={onRetry} aria-label="Retry camera">
          <CameraOff aria-hidden="true" size={18} />
          Retry
        </Button>
      ) : null}
    </div>
  )
}
