/** Axis-aligned box in `[x, y, width, height]` pixel space. */
export type BBox = readonly [x: number, y: number, w: number, h: number]

export type Size = { width: number; height: number }

export type Rect = { x: number; y: number; w: number; h: number }

export type Point = { x: number; y: number }

export type FitMode = 'cover' | 'contain'

export type ObjectFitLayout = {
  /** CSS pixels per content (video) pixel. */
  scale: number
  /** Offset of the content origin inside the element (element CSS px). */
  offsetX: number
  offsetY: number
}

/**
 * Layout for CSS `object-fit: cover | contain` with `object-position: center`.
 * Content is the intrinsic video size; element is the laid-out box.
 */
export function objectFitLayout(content: Size, element: Size, fit: FitMode): ObjectFitLayout {
  if (content.width <= 0 || content.height <= 0 || element.width <= 0 || element.height <= 0) {
    return { scale: 1, offsetX: 0, offsetY: 0 }
  }

  const scaleX = element.width / content.width
  const scaleY = element.height / content.height
  const scale = fit === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY)
  const drawnW = content.width * scale
  const drawnH = content.height * scale
  return {
    scale,
    offsetX: (element.width - drawnW) / 2,
    offsetY: (element.height - drawnH) / 2,
  }
}

/** Region of the video that remains visible inside the element (video pixel space). */
export function visibleVideoRect(content: Size, element: Size, fit: FitMode): Rect {
  if (content.width <= 0 || content.height <= 0) {
    return { x: 0, y: 0, w: 0, h: 0 }
  }
  if (fit === 'contain') {
    return { x: 0, y: 0, w: content.width, h: content.height }
  }

  const { scale } = objectFitLayout(content, element, fit)
  if (scale <= 0) return { x: 0, y: 0, w: content.width, h: content.height }

  const visibleW = Math.min(content.width, element.width / scale)
  const visibleH = Math.min(content.height, element.height / scale)
  return {
    x: (content.width - visibleW) / 2,
    y: (content.height - visibleH) / 2,
    w: visibleW,
    h: visibleH,
  }
}

/** Mirror a bbox horizontally in video space (`x' = videoWidth - x - w`). */
export function mirrorBBox(bbox: BBox, videoWidth: number): BBox {
  const [x, y, w, h] = bbox
  return [videoWidth - x - w, y, w, h]
}

export function bboxArea(bbox: BBox): number {
  const w = Math.max(0, bbox[2])
  const h = Math.max(0, bbox[3])
  return w * h
}

export function pointInBBox(point: Point, bbox: BBox): boolean {
  const [x, y, w, h] = bbox
  return point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h
}

/**
 * Map a point from element CSS coordinates to video pixel coordinates.
 * When `mirrored`, the preview is CSS-flipped; undo that so the point lands on the same video pixel.
 */
export function elementPointToVideo(
  point: Point,
  content: Size,
  element: Size,
  fit: FitMode,
  mirrored: boolean,
): Point {
  const { scale, offsetX, offsetY } = objectFitLayout(content, element, fit)
  if (scale <= 0) return { x: 0, y: 0 }

  let x = (point.x - offsetX) / scale
  const y = (point.y - offsetY) / scale
  if (mirrored) {
    x = content.width - x
  }
  return { x, y }
}

/** Map a video-space bbox to element CSS coordinates (after optional mirror). */
export function videoBBoxToElement(
  bbox: BBox,
  content: Size,
  element: Size,
  fit: FitMode,
  mirrored: boolean,
): Rect {
  const source = mirrored ? mirrorBBox(bbox, content.width) : bbox
  const { scale, offsetX, offsetY } = objectFitLayout(content, element, fit)
  return {
    x: offsetX + source[0] * scale,
    y: offsetY + source[1] * scale,
    w: source[2] * scale,
    h: source[3] * scale,
  }
}

/**
 * Clamp a label rect so it stays inside `bounds` (video space).
 * Prefers sitting just above the box; falls back below or inside if needed.
 */
export function clampLabelRect(label: Rect, preferredAnchor: Rect, bounds: Rect): Rect {
  const w = Math.min(label.w, bounds.w)
  const h = Math.min(label.h, bounds.h)
  let x = preferredAnchor.x
  let y = preferredAnchor.y - h - 4

  if (y < bounds.y) {
    y = preferredAnchor.y + preferredAnchor.h + 4
  }
  if (y + h > bounds.y + bounds.h) {
    y = Math.max(bounds.y, Math.min(preferredAnchor.y, bounds.y + bounds.h - h))
  }

  x = Math.max(bounds.x, Math.min(x, bounds.x + bounds.w - w))
  y = Math.max(bounds.y, Math.min(y, bounds.y + bounds.h - h))
  return { x, y, w, h }
}

export type HitTestItem = {
  bbox: BBox
}

/**
 * Hit-test in video pixel space. Among boxes that contain the point, the smallest area wins
 * (SPEC §6.3: stacked boxes → pick the smallest).
 */
export function hitTestSmallest<T extends HitTestItem>(point: Point, items: readonly T[]): T | null {
  let best: T | null = null
  let bestArea = Infinity
  for (const item of items) {
    if (!pointInBBox(point, item.bbox)) continue
    const area = bboxArea(item.bbox)
    if (area < bestArea) {
      best = item
      bestArea = area
    }
  }
  return best
}

/** Tailwind `md` breakpoint — matches `object-cover md:object-contain` on the preview. */
export const DESKTOP_FIT_MIN_WIDTH_PX = 768

export function fitModeForViewportWidth(widthPx: number): FitMode {
  return widthPx >= DESKTOP_FIT_MIN_WIDTH_PX ? 'contain' : 'cover'
}
