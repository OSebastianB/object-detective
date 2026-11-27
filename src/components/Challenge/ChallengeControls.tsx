import { Camera, CameraOff, RefreshCcw, SkipForward, Square } from 'lucide-react'
import type { CameraStatus } from '../../services/cameraService.ts'
import type { ModelStatus } from '../../types/detection.ts'
import { Button } from '../ui/Button.tsx'

type ChallengeControlsProps = {
  phase: 'ready' | 'running' | 'held' | 'success' | 'timeout'
  status: CameraStatus
  modelStatus: ModelStatus
  canSwitch: boolean
  isBusy: boolean
  canRetryCamera: boolean
  canRetryModel: boolean
  onStart: () => void
  onSkip: () => void
  onRetryRound: () => void
  onQuit: () => void
  onSwitch: () => void
  onStop: () => void
  onRetryCamera: () => void
  onRetryModel: () => void
}

export function ChallengeControls({
  phase,
  status,
  modelStatus,
  canSwitch,
  isBusy,
  canRetryCamera,
  canRetryModel,
  onStart,
  onSkip,
  onRetryRound,
  onQuit,
  onSwitch,
  onStop,
  onRetryCamera,
  onRetryModel,
}: ChallengeControlsProps) {
  const showStart =
    (phase === 'ready' || phase === 'held') &&
    status === 'idle' &&
    modelStatus !== 'error'
  const showSkip = phase === 'ready' || phase === 'running' || phase === 'held' || phase === 'timeout'
  const showRetryRound = phase === 'timeout'
  const showStop =
    phase === 'running' &&
    (status === 'live' ||
      status === 'paused' ||
      status === 'requesting' ||
      status === 'initializing' ||
      modelStatus === 'loading')
  const showSwitch = phase === 'running' && (status === 'live' || status === 'paused')
  const showRetryCamera = status === 'error' && canRetryCamera
  const showRetryModel = modelStatus === 'error' && canRetryModel

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {showStart ? (
        <Button variant="primary" onClick={onStart} disabled={isBusy} aria-label="Start challenge round">
          <Camera aria-hidden="true" size={18} />
          {phase === 'held' ? 'Continue' : 'Start'}
        </Button>
      ) : null}

      {showRetryRound ? (
        <Button variant="primary" onClick={onRetryRound} aria-label="Retry challenge round">
          <RefreshCcw aria-hidden="true" size={18} />
          Retry
        </Button>
      ) : null}

      {showSkip ? (
        <Button variant="secondary" onClick={onSkip} aria-label="Skip target without points">
          <SkipForward aria-hidden="true" size={18} />
          Skip
        </Button>
      ) : null}

      {showStop ? (
        <Button variant="danger" onClick={onStop} aria-label="Stop camera">
          <Square aria-hidden="true" size={16} />
          Stop
        </Button>
      ) : null}

      {showSwitch ? (
        <Button
          variant="secondary"
          onClick={onSwitch}
          disabled={!canSwitch || isBusy}
          aria-label="Switch camera"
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

      <Button variant="ghost" onClick={onQuit} aria-label="Back to level select">
        Quit
      </Button>
    </div>
  )
}
