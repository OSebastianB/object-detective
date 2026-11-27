import type { RefObject } from 'react'
import { modelLoadPhaseLabel } from '../../lib/modelLoadLabel.ts'
import type { ScannerUiLabel } from '../../lib/scannerStatus.ts'
import type { CameraErrorInfo, CameraStatus, FacingMode } from '../../services/cameraService.ts'
import type { DetectionErrorInfo, ModelLoadPhase } from '../../services/detectionService.ts'
import type { Detection, ModelStatus } from '../../types/detection.ts'
import type { Lang } from '../../types/object.ts'
import {
  DetectionOverlay,
  type DetectionSelection,
} from '../DetectionOverlay/DetectionOverlay.tsx'

type ChallengeArenaProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  detectionsRef: RefObject<readonly Detection[]>
  status: CameraStatus
  modelStatus: ModelStatus
  loadPhase: ModelLoadPhase
  label: ScannerUiLabel
  error: CameraErrorInfo | null
  modelError: DetectionErrorInfo | null
  mirrored: boolean
  facingMode: FacingMode | null
  slowBackend: boolean
  lang: Lang
  prompt: string
  clock: string
  selected: DetectionSelection | null
  onSelect: (selection: DetectionSelection | null) => void
  idleMessage: string
}

export function ChallengeArena({
  videoRef,
  detectionsRef,
  status,
  modelStatus,
  loadPhase,
  label,
  error,
  modelError,
  mirrored,
  facingMode,
  slowBackend,
  lang,
  prompt,
  clock,
  selected,
  onSelect,
  idleMessage,
}: ChallengeArenaProps) {
  const showVideo = status === 'live' || status === 'paused' || status === 'initializing'
  const facingLabel = facingMode === 'user' ? 'Front camera' : facingMode === 'environment' ? 'Back camera' : null
  const phaseLabel = modelLoadPhaseLabel(loadPhase)
  const overlayActive = modelStatus === 'ready' && (status === 'live' || status === 'paused')

  return (
    <section className="flex w-full flex-col gap-3">
      <div className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-surface">
        <div className="relative aspect-[3/4] w-full bg-background md:aspect-video">
          <video
            ref={videoRef}
            className={`absolute inset-0 h-full w-full object-cover md:object-contain ${mirrored ? '-scale-x-100' : ''} ${showVideo ? 'opacity-100' : 'opacity-0'}`}
            playsInline
            muted
            autoPlay
            aria-label="Challenge camera preview"
          />

          <DetectionOverlay
            videoRef={videoRef}
            detectionsRef={detectionsRef}
            mirrored={mirrored}
            lang={lang}
            active={overlayActive}
            selected={selected}
            onSelect={onSelect}
          />

          {!showVideo ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="text-lg font-medium tracking-tight">Find It!</p>
              <p className="max-w-sm text-sm text-muted">{idleMessage}</p>
            </div>
          ) : null}

          {status === 'requesting' || status === 'initializing' || modelStatus === 'loading' ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/55">
              <div className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-center text-sm text-foreground">
                <p>{label}…</p>
                {phaseLabel ? <p className="mt-1 text-xs text-muted">{phaseLabel}</p> : null}
              </div>
            </div>
          ) : null}

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <span
              className="min-w-0 max-w-[70%] truncate rounded-xl border border-accent/30 bg-background/80 px-3 py-1.5 text-sm font-medium text-accent backdrop-blur-sm"
              aria-live="polite"
              title={prompt}
            >
              {prompt}
            </span>
            <span
              className="shrink-0 rounded-xl border border-foreground/10 bg-background/80 px-3 py-1.5 font-mono text-sm font-medium text-foreground backdrop-blur-sm"
              aria-live="polite"
            >
              {clock}
            </span>
          </div>

          {facingLabel ? (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-end p-3">
              <span className="rounded-xl border border-foreground/10 bg-background/75 px-3 py-1.5 text-xs text-muted backdrop-blur-sm">
                {facingLabel}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {error.message}
        </p>
      ) : null}

      {modelError ? (
        <p className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">
          {modelError.message}
        </p>
      ) : null}

      {slowBackend && modelStatus === 'ready' ? (
        <p className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-sm text-muted" role="status">
          WebGL is unavailable, so detection runs on the CPU and will be slower.
        </p>
      ) : null}
    </section>
  )
}
