import { detectionLabel } from '../data/classNames.ts'
import { drawDetections, clearCanvas } from '../lib/drawDetections.ts'
import { visibleVideoRect } from '../lib/geometry.ts'
import type { Lang } from '../types/object.ts'
import type { Detection } from '../types/detection.ts'
import { detectObjects } from './detectionService.ts'

export type SnapshotResult = {
  /** Canvas with mirrored frame (if needed) and drawn boxes. */
  canvas: HTMLCanvasElement
  blob: Blob
  objectUrl: string
  fileName: string
  detections: Detection[]
}

export type CaptureSnapshotOptions = {
  video: HTMLVideoElement
  minScore: number
  mirrored: boolean
  lang: Lang
}

function pad2(n: number): string {
  return n.toString().padStart(2, '0')
}

/** `object-detective-YYYYMMDD-HHmmss.png` in local time. */
export function snapshotFileName(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = pad2(date.getMonth() + 1)
  const d = pad2(date.getDate())
  const hh = pad2(date.getHours())
  const mm = pad2(date.getMinutes())
  const ss = pad2(date.getSeconds())
  return `object-detective-${y}${m}${d}-${hh}${mm}${ss}.png`
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Could not encode the snapshot as PNG.'))
    }, type)
  })
}

export function canShareSnapshotFile(file: File): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false
  try {
    return navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}

export async function shareSnapshotFile(file: File): Promise<'shared' | 'unavailable' | 'cancelled'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unavailable'
  }
  if (!canShareSnapshotFile(file)) return 'unavailable'
  try {
    await navigator.share({ files: [file], title: 'Object Detective snapshot' })
    return 'shared'
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
    throw err
  }
}

export function revokeSnapshotUrl(url: string | null | undefined): void {
  if (!url) return
  URL.revokeObjectURL(url)
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // Revoke on next tick so the download can start.
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * Freeze the current video frame, run one inference through the shared lock,
 * then composite boxes with the same `drawDetections` path as the live overlay.
 */
export async function captureSnapshot(options: CaptureSnapshotOptions): Promise<SnapshotResult> {
  const { video, minScore, mirrored, lang } = options
  const width = video.videoWidth
  const height = video.videoHeight
  if (width <= 0 || height <= 0) {
    throw new Error('Camera frame is not ready for a snapshot yet.')
  }

  const source = document.createElement('canvas')
  source.width = width
  source.height = height
  const sourceCtx = source.getContext('2d')
  if (!sourceCtx) throw new Error('Could not create a snapshot canvas.')
  sourceCtx.drawImage(video, 0, 0, width, height)

  const detections = await detectObjects(source, minScore)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not create a snapshot canvas.')

  clearCanvas(ctx, width, height)
  if (mirrored) {
    ctx.save()
    ctx.translate(width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(source, 0, 0, width, height)
    ctx.restore()
  } else {
    ctx.drawImage(source, 0, 0, width, height)
  }

  // Snapshot preview is 1:1 with the bitmap; displayScale 1 keeps strokes in image pixels.
  // Labels stay upright: mirrored=true flips box x on the already-mirrored bitmap.
  drawDetections(ctx, {
    detections,
    mirrored,
    videoWidth: width,
    videoHeight: height,
    displayScale: 1,
    visibleRect: visibleVideoRect({ width, height }, { width, height }, 'contain'),
    labelFor: (d) => detectionLabel(d.className, d.score, lang),
  })

  const blob = await canvasToBlob(canvas)
  const fileName = snapshotFileName()
  const objectUrl = URL.createObjectURL(blob)

  return { canvas, blob, objectUrl, fileName, detections }
}
