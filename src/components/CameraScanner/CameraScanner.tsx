import type { RefObject } from 'react'
import type { CameraErrorInfo, CameraStatus, FacingMode } from '../../services/cameraService.ts'
import type { CameraReleaseReason } from '../../hooks/useCamera.ts'
import type { ScannerUiLabel } from '../../lib/scannerStatus.ts'
import { CameraControls } from './CameraControls.tsx'

type CameraScannerProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  status: CameraStatus
  label: ScannerUiLabel
  error: CameraErrorInfo | null
  releaseReason: CameraReleaseReason
  mirrored: boolean
  facingMode: FacingMode | null
  canSwitch: boolean
  isBusy: boolean
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onSwitch: () => void
  onRetry: () => void
}

export function CameraScanner({
  videoRef,
  status,
  label,
  error,
  releaseReason,
  mirrored,
  facingMode,
  canSwitch,
  isBusy,
  onStart,
  onPause,
  onResume,
  onStop,
  onSwitch,
  onRetry,
}: CameraScannerProps) {
  const showVideo = status === 'live' || status === 'paused' || status === 'initializing'
  const facingLabel = facingMode === 'user' ? 'Front camera' : facingMode === 'environment' ? 'Back camera' : null

  return (
    <section className="flex w-full flex-col gap-4">
      <div className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-surface">
        <div className="relative aspect-[3/4] w-full bg-background md:aspect-video">
          <video
            ref={videoRef}
            className={`absolute inset-0 h-full w-full object-cover md:object-contain ${mirrored ? '-scale-x-100' : ''} ${showVideo ? 'opacity-100' : 'opacity-0'}`}
            playsInline
            muted
            autoPlay
            aria-label="Camera preview"
          />

          {!showVideo ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-lg font-medium tracking-tight">AI Live Scanner</p>
              <p className="max-w-sm text-sm text-muted">
                Camera stays off until you press Start Scanning. Preview stays on this device.
              </p>
            </div>
          ) : null}

          {status === 'requesting' || status === 'initializing' ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/55">
              <p className="rounded-2xl border border-foreground/10 bg-surface px-4 py-2 text-sm text-foreground">
                {label}…
              </p>
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <span
              className="rounded-xl border border-foreground/10 bg-background/75 px-3 py-1.5 text-xs font-medium text-foreground backdrop-blur-sm"
              aria-live="polite"
            >
              {label}
            </span>
            {facingLabel ? (
              <span className="rounded-xl border border-foreground/10 bg-background/75 px-3 py-1.5 text-xs text-muted backdrop-blur-sm">
                {facingLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {error ? (
          <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
            {error.message}
          </p>
        ) : null}

        {releaseReason === 'hidden' && status === 'idle' ? (
          <p className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-sm text-muted" aria-live="polite">
            Camera was released because the tab was hidden or the screen locked. Tap Start Scanning to continue.
          </p>
        ) : null}

        <CameraControls
          status={status}
          canSwitch={canSwitch}
          isBusy={isBusy}
          canRetry={error?.canRetry ?? false}
          onStart={onStart}
          onPause={onPause}
          onResume={onResume}
          onStop={onStop}
          onSwitch={onSwitch}
          onRetry={onRetry}
        />
      </div>
    </section>
  )
}
