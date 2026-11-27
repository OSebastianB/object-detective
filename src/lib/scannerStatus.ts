import type { CameraStatus } from '../services/cameraService.ts'

/** Model status is idle in Phase 2 (no AI yet). Kept for label composition. */
export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error'

export type ScannerUiLabel =
  | 'Idle'
  | 'Camera Initializing'
  | 'AI Model Loading'
  | 'AI Ready'
  | 'Scanning'
  | 'Object Detected'
  | 'Paused'
  | 'Error'
  | 'Camera Ready'

export function deriveScannerLabel(
  cameraStatus: CameraStatus,
  modelStatus: ModelStatus = 'idle',
  hasDetections = false,
): ScannerUiLabel {
  if (cameraStatus === 'error' || modelStatus === 'error') return 'Error'
  if (cameraStatus === 'paused') return 'Paused'
  if (cameraStatus === 'requesting' || cameraStatus === 'initializing') return 'Camera Initializing'
  if (modelStatus === 'loading') return 'AI Model Loading'
  if (cameraStatus === 'live' && modelStatus === 'ready') {
    return hasDetections ? 'Object Detected' : 'Scanning'
  }
  if (cameraStatus === 'live') return 'Camera Ready'
  if (cameraStatus === 'idle' && modelStatus === 'ready') return 'AI Ready'
  return 'Idle'
}
