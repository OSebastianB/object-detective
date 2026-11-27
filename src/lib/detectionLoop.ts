export const MIN_INFERENCE_INTERVAL_MS = 100
export const UI_UPDATE_INTERVAL_MS = 250
export const MAX_DETECT_BOXES = 10

/** Next wait after an inference: at least 100ms, and at least as long as the last run. */
export function nextInferenceDelayMs(inferenceDurationMs: number, now = performance.now(), lastStartedAt = 0): number {
  const elapsed = Math.max(0, now - lastStartedAt)
  const floor = Math.max(MIN_INFERENCE_INTERVAL_MS, Math.max(0, inferenceDurationMs))
  return Math.max(0, floor - elapsed)
}

export function shouldAcceptDetectionGeneration(current: number, expected: number): boolean {
  return current === expected
}

export function canRunDetectionFrame(video: {
  readyState: number
  videoWidth: number
  paused: boolean
}, tabVisible: boolean): boolean {
  return tabVisible && !video.paused && video.readyState >= 2 && video.videoWidth > 0
}
