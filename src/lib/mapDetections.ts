import { isCocoClass } from '../data/categories.ts'
import type { Detection } from '../types/detection.ts'

/** Raw shape returned by coco-ssd `detect()` (field is `class`, not `className`). */
export interface CocoDetectedObject {
  bbox: [number, number, number, number] | number[]
  class: string
  score: number
}

/**
 * Maps coco-ssd detections to app `Detection` values.
 * Bbox from the library is `[x, y, width, height]` in the source pixel space.
 */
export function mapCocoDetectedObjects(raw: readonly CocoDetectedObject[]): Detection[] {
  const detections: Detection[] = []
  for (const item of raw) {
    if (!isCocoClass(item.class)) continue
    if (!Number.isFinite(item.score) || item.score < 0 || item.score > 1) continue
    if (!Array.isArray(item.bbox) || item.bbox.length !== 4) continue
    const [x, y, w, h] = item.bbox
    if (![x, y, w, h].every((n) => typeof n === 'number' && Number.isFinite(n))) continue
    detections.push({
      className: item.class,
      score: item.score,
      bbox: [x, y, w, h],
    })
  }
  return detections
}
