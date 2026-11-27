import type { Detection } from '../types/detection.ts'
import {
  clampLabelRect,
  mirrorBBox,
  type BBox,
  type Rect,
} from './geometry.ts'

/** Theme tokens mirrored as canvas colors (canvas cannot read `@theme` directly). */
export const DRAW_COLORS = {
  box: '#C6F36A',
  selected: '#F2F3EE',
  labelBg: 'rgba(16, 17, 16, 0.82)',
  labelText: '#F2F3EE',
} as const

export type DrawDetectionsOptions = {
  detections: readonly Detection[]
  /** When true, flip box x in video space; text stays upright. */
  mirrored: boolean
  videoWidth: number
  videoHeight: number
  /** CSS pixels per video pixel — thickens strokes/fonts so they stay readable on screen. */
  displayScale: number
  /** Visible video region (for cover crop label clamping). */
  visibleRect: Rect
  /** Index into `detections` to emphasize, or -1/null for none. */
  selectedIndex?: number | null
  labelFor: (detection: Detection) => string
  colors?: Partial<typeof DRAW_COLORS>
  /** Target stroke width in CSS pixels before compensation. */
  strokeCssPx?: number
  /** Target label font size in CSS pixels before compensation. */
  fontCssPx?: number
}

function strokeWidthForDisplay(displayScale: number, strokeCssPx: number): number {
  const scale = displayScale > 0 ? displayScale : 1
  return Math.max(1, strokeCssPx / scale)
}

function fontSizeForDisplay(displayScale: number, fontCssPx: number): number {
  const scale = displayScale > 0 ? displayScale : 1
  return Math.max(10, fontCssPx / scale)
}

function drawBox(
  ctx: CanvasRenderingContext2D,
  bbox: BBox,
  color: string,
  lineWidth: number,
): void {
  const [x, y, w, h] = bbox
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.strokeRect(x, y, w, h)
}

function measureLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSize: number,
): { w: number; h: number; padX: number; padY: number } {
  const padX = fontSize * 0.45
  const padY = fontSize * 0.28
  ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, sans-serif`
  const metrics = ctx.measureText(text)
  return {
    w: metrics.width + padX * 2,
    h: fontSize + padY * 2,
    padX,
    padY,
  }
}

/**
 * Draw detection boxes + labels in video pixel space onto a canvas that shares
 * the video's intrinsic resolution (and the same CSS object-fit as the preview).
 */
export function drawDetections(ctx: CanvasRenderingContext2D, options: DrawDetectionsOptions): void {
  const {
    detections,
    mirrored,
    videoWidth,
    displayScale,
    visibleRect,
    selectedIndex = null,
    labelFor,
    colors: colorOverrides,
    strokeCssPx = 2.5,
    fontCssPx = 13,
  } = options

  const colors = { ...DRAW_COLORS, ...colorOverrides }
  const lineWidth = strokeWidthForDisplay(displayScale, strokeCssPx)
  const fontSize = fontSizeForDisplay(displayScale, fontCssPx)

  ctx.save()
  ctx.textBaseline = 'top'

  detections.forEach((detection, index) => {
    const bbox = mirrored ? mirrorBBox(detection.bbox, videoWidth) : detection.bbox
    const isSelected = selectedIndex === index
    const color = isSelected ? colors.selected : colors.box
    drawBox(ctx, bbox, color, isSelected ? lineWidth * 1.35 : lineWidth)

    const text = labelFor(detection)
    const measured = measureLabel(ctx, text, fontSize)
    const preferred: Rect = { x: bbox[0], y: bbox[1], w: bbox[2], h: bbox[3] }
    const labelRect = clampLabelRect(
      { x: bbox[0], y: bbox[1] - measured.h, w: measured.w, h: measured.h },
      preferred,
      visibleRect,
    )

    ctx.fillStyle = colors.labelBg
    ctx.fillRect(labelRect.x, labelRect.y, labelRect.w, labelRect.h)
    ctx.fillStyle = colors.labelText
    ctx.font = `600 ${fontSize}px ui-sans-serif, system-ui, sans-serif`
    ctx.fillText(text, labelRect.x + measured.padX, labelRect.y + measured.padY)
  })

  ctx.restore()
}

export function clearCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height)
}
