import type { RefObject } from 'react'
import type { CameraReleaseReason } from '../../hooks/useCamera.ts'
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
import { ObjectInfoCard } from '../ObjectInfoCard/ObjectInfoCard.tsx'
import { CameraControls } from './CameraControls.tsx'
import { ConfidenceSlider } from './ConfidenceSlider.tsx'
import { DetectionList } from './DetectionList.tsx'

type CameraScannerProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  detectionsRef: RefObject<readonly Detection[]>
  status: CameraStatus
  modelStatus: ModelStatus
  loadPhase: ModelLoadPhase
  label: ScannerUiLabel
  error: CameraErrorInfo | null
  modelError: DetectionErrorInfo | null
  releaseReason: CameraReleaseReason
  mirrored: boolean
  facingMode: FacingMode | null
  canSwitch: boolean
  isBusy: boolean
  slowBackend: boolean
  confidence: number
  detections: readonly Detection[]
  lang: Lang
  selected: DetectionSelection | null
  capturing: boolean
  onSelect: (selection: DetectionSelection | null) => void
  onConfidenceChange: (value: number) => void
  onStart: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onSwitch: () => void
  onCapture: () => void
  onRetryCamera: () => void
  onRetryModel: () => void
}

export function CameraScanner({
  videoRef,
  detectionsRef,
  status,
  modelStatus,
  loadPhase,
  label,
  error,
  modelError,
  releaseReason,
  mirrored,
  facingMode,
  canSwitch,
  isBusy,
  slowBackend,
  confidence,
  detections,
  lang,
  selected,
  capturing,
  onSelect,
  onConfidenceChange,
  onStart,
  onPause,
  onResume,
  onStop,
  onSwitch,
  onCapture,
  onRetryCamera,
  onRetryModel,
}: CameraScannerProps) {
  const showVideo = status === 'live' || status === 'paused' || status === 'initializing'
  const facingLabel = facingMode === 'user' ? 'Front camera' : facingMode === 'environment' ? 'Back camera' : null
  const phaseLabel = modelLoadPhaseLabel(loadPhase)
  const showDetectionPanel = modelStatus === 'ready' && (status === 'live' || status === 'paused')
  const overlayActive = showDetectionPanel
  const showResultsChrome = showDetectionPanel || selected !== null

  return (
    <section className="flex w-full flex-col gap-3 md:flex-row md:items-start md:gap-4">
      <div
        className={`flex min-w-0 flex-1 flex-col gap-3 ${showResultsChrome ? 'pb-[min(42dvh,20rem)] md:pb-0' : ''}`}
      >
        <div className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-surface">
          {/* Near-fullscreen preview on mobile; 16:9 card on desktop (SPEC §6.2). */}
          <div className="relative h-[min(72dvh,calc(100dvh-14rem))] w-full bg-background md:aspect-video md:h-auto">
            <video
              ref={videoRef}
              className={`absolute inset-0 h-full w-full object-cover md:object-contain ${mirrored ? '-scale-x-100' : ''} ${showVideo ? 'opacity-100' : 'opacity-0'}`}
              playsInline
              muted
              autoPlay
              aria-label="Camera preview"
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
                <p className="text-lg font-medium tracking-tight">AI Live Scanner</p>
                <p className="max-w-sm text-sm text-muted">
                  Camera stays off until you press Start Scanning. Frames stay on this device; the model downloads once
                  from Google storage.
                </p>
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

          {releaseReason === 'hidden' && status === 'idle' ? (
            <p
              className="rounded-2xl border border-foreground/10 bg-surface px-4 py-3 text-sm text-muted"
              aria-live="polite"
            >
              Camera was released because the tab was hidden or the screen locked. Tap Start Scanning to continue.
            </p>
          ) : null}

          <ConfidenceSlider value={confidence} onChange={onConfidenceChange} />

          <CameraControls
            status={status}
            modelStatus={modelStatus}
            canSwitch={canSwitch}
            isBusy={isBusy}
            canRetryCamera={error?.canRetry ?? false}
            canRetryModel={modelError?.canRetry ?? false}
            canCapture={showDetectionPanel}
            capturing={capturing}
            onStart={onStart}
            onPause={onPause}
            onResume={onResume}
            onStop={onStop}
            onSwitch={onSwitch}
            onCapture={onCapture}
            onRetryCamera={onRetryCamera}
            onRetryModel={onRetryModel}
          />
        </div>
      </div>

      {/* Results: bottom sheet on mobile, sidebar on desktop (SPEC §6.2). */}
      <aside
        className={`z-10 flex w-full flex-col gap-3 md:sticky md:top-20 md:w-80 md:shrink-0 md:self-start ${
          showResultsChrome
            ? 'fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] max-h-[42dvh] overflow-y-auto rounded-t-3xl border border-foreground/10 bg-surface/95 px-3 pb-3 pt-2 backdrop-blur-md md:static md:max-h-[min(70dvh,40rem)] md:overflow-y-auto md:rounded-3xl md:bg-transparent md:p-0 md:backdrop-blur-none'
            : 'hidden md:flex'
        }`}
        aria-label="Detection results panel"
      >
        {showResultsChrome ? (
          <>
            <div
              className="mx-auto mt-1 h-1 w-10 shrink-0 rounded-full bg-foreground/20 md:hidden"
              aria-hidden="true"
            />
            {selected ? (
              <ObjectInfoCard selection={selected} lang={lang} onClose={() => onSelect(null)} />
            ) : null}
            <DetectionList
              detections={detections}
              active={showDetectionPanel}
              lang={lang}
              selected={selected}
              onSelect={onSelect}
            />
          </>
        ) : (
          <div className="hidden rounded-3xl border border-foreground/10 bg-surface px-4 py-4 md:block">
            <p className="text-sm font-medium text-foreground">Results</p>
            <p className="mt-1 text-sm text-muted">
              Detected objects and object details appear here after you start scanning.
            </p>
          </div>
        )}
      </aside>
    </section>
  )
}
