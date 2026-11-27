import { describe, expect, it } from 'vitest'
import {
  clampLabelRect,
  elementPointToVideo,
  fitModeForViewportWidth,
  hitTestSmallest,
  mirrorBBox,
  objectFitLayout,
  videoBBoxToElement,
  visibleVideoRect,
  type BBox,
} from './geometry.ts'

const PORTRAIT_VIDEO = { width: 720, height: 1280 }
const LANDSCAPE_VIDEO = { width: 1280, height: 720 }
const PHONE_ELEMENT = { width: 360, height: 640 }
const DESKTOP_ELEMENT = { width: 960, height: 540 }

describe('objectFitLayout', () => {
  it('cover on portrait phone crops the long edges and centers', () => {
    const layout = objectFitLayout(PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover')
    // scale = max(360/720, 640/1280) = max(0.5, 0.5) = 0.5 → exact fit, no crop offset
    expect(layout.scale).toBeCloseTo(0.5)
    expect(layout.offsetX).toBeCloseTo(0)
    expect(layout.offsetY).toBeCloseTo(0)
  })

  it('cover on landscape video in a tall phone crops left/right', () => {
    const layout = objectFitLayout(LANDSCAPE_VIDEO, PHONE_ELEMENT, 'cover')
    // scale = max(360/1280, 640/720) = max(0.28125, 0.888…) ≈ 0.8889
    expect(layout.scale).toBeCloseTo(640 / 720)
    const drawnW = LANDSCAPE_VIDEO.width * layout.scale
    expect(layout.offsetX).toBeCloseTo((PHONE_ELEMENT.width - drawnW) / 2)
    expect(layout.offsetY).toBeCloseTo(0)
  })

  it('contain on desktop letterboxes landscape video', () => {
    const layout = objectFitLayout(LANDSCAPE_VIDEO, DESKTOP_ELEMENT, 'contain')
    expect(layout.scale).toBeCloseTo(Math.min(960 / 1280, 540 / 720))
    expect(layout.scale).toBeCloseTo(0.75)
    expect(layout.offsetX).toBeCloseTo(0)
    expect(layout.offsetY).toBeCloseTo(0)
  })

  it('contain on portrait video in a wide element letterboxes left/right', () => {
    const layout = objectFitLayout(PORTRAIT_VIDEO, DESKTOP_ELEMENT, 'contain')
    expect(layout.scale).toBeCloseTo(Math.min(960 / 720, 540 / 1280))
    const drawnW = PORTRAIT_VIDEO.width * layout.scale
    expect(layout.offsetX).toBeCloseTo((DESKTOP_ELEMENT.width - drawnW) / 2)
    expect(layout.offsetY).toBeCloseTo(0)
  })
})

describe('visibleVideoRect', () => {
  it('contain keeps the full video visible', () => {
    expect(visibleVideoRect(LANDSCAPE_VIDEO, PHONE_ELEMENT, 'contain')).toEqual({
      x: 0,
      y: 0,
      w: 1280,
      h: 720,
    })
  })

  it('cover crops landscape video on a tall phone to the centered strip', () => {
    const visible = visibleVideoRect(LANDSCAPE_VIDEO, PHONE_ELEMENT, 'cover')
    const scale = 640 / 720
    const visibleW = PHONE_ELEMENT.width / scale
    expect(visible.y).toBeCloseTo(0)
    expect(visible.h).toBeCloseTo(LANDSCAPE_VIDEO.height)
    expect(visible.w).toBeCloseTo(visibleW)
    expect(visible.x).toBeCloseTo((LANDSCAPE_VIDEO.width - visibleW) / 2)
  })

  it('cover on matching portrait aspect leaves the full frame', () => {
    expect(visibleVideoRect(PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover')).toEqual({
      x: 0,
      y: 0,
      w: 720,
      h: 1280,
    })
  })
})

describe('mirrorBBox', () => {
  it('flips x while preserving y, width, and height', () => {
    const box: BBox = [100, 40, 200, 80]
    expect(mirrorBBox(box, 1280)).toEqual([1280 - 100 - 200, 40, 200, 80])
  })

  it('is its own inverse', () => {
    const box: BBox = [50, 10, 30, 20]
    expect(mirrorBBox(mirrorBBox(box, 720), 720)).toEqual([...box])
  })
})

describe('elementPointToVideo / videoBBoxToElement', () => {
  it('maps the center through contain landscape without mirror', () => {
    const layout = objectFitLayout(LANDSCAPE_VIDEO, DESKTOP_ELEMENT, 'contain')
    const center = { x: DESKTOP_ELEMENT.width / 2, y: DESKTOP_ELEMENT.height / 2 }
    const videoPt = elementPointToVideo(center, LANDSCAPE_VIDEO, DESKTOP_ELEMENT, 'contain', false)
    expect(videoPt.x).toBeCloseTo(LANDSCAPE_VIDEO.width / 2)
    expect(videoPt.y).toBeCloseTo(LANDSCAPE_VIDEO.height / 2)

    const box: BBox = [100, 50, 40, 20]
    const screen = videoBBoxToElement(box, LANDSCAPE_VIDEO, DESKTOP_ELEMENT, 'contain', false)
    expect(screen.x).toBeCloseTo(layout.offsetX + 100 * layout.scale)
    expect(screen.y).toBeCloseTo(layout.offsetY + 50 * layout.scale)
    expect(screen.w).toBeCloseTo(40 * layout.scale)
    expect(screen.h).toBeCloseTo(20 * layout.scale)
  })

  it('undoes CSS mirror so a tap on the visual left hits the video right', () => {
    const leftEdge = { x: 0, y: PHONE_ELEMENT.height / 2 }
    const mirrored = elementPointToVideo(leftEdge, PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover', true)
    const plain = elementPointToVideo(leftEdge, PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover', false)
    expect(plain.x).toBeCloseTo(0)
    expect(mirrored.x).toBeCloseTo(PORTRAIT_VIDEO.width)
    expect(mirrored.y).toBeCloseTo(plain.y)
  })

  it('round-trips a portrait cover bbox with mirror', () => {
    const box: BBox = [80, 200, 120, 160]
    const screen = videoBBoxToElement(box, PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover', true)
    const mid = { x: screen.x + screen.w / 2, y: screen.y + screen.h / 2 }
    const back = elementPointToVideo(mid, PORTRAIT_VIDEO, PHONE_ELEMENT, 'cover', true)
    expect(back.x).toBeCloseTo(box[0] + box[2] / 2)
    expect(back.y).toBeCloseTo(box[1] + box[3] / 2)
  })
})

describe('clampLabelRect', () => {
  it('keeps labels inside the visible cover crop', () => {
    const bounds = visibleVideoRect(LANDSCAPE_VIDEO, PHONE_ELEMENT, 'cover')
    const anchor = { x: bounds.x + 10, y: bounds.y + 10, w: 80, h: 40 }
    const label = clampLabelRect({ x: 0, y: 0, w: 100, h: 24 }, anchor, bounds)
    expect(label.x).toBeGreaterThanOrEqual(bounds.x)
    expect(label.y).toBeGreaterThanOrEqual(bounds.y)
    expect(label.x + label.w).toBeLessThanOrEqual(bounds.x + bounds.w + 1e-6)
    expect(label.y + label.h).toBeLessThanOrEqual(bounds.y + bounds.h + 1e-6)
  })

  it('places the label below the box when there is no room above', () => {
    const bounds = { x: 0, y: 0, w: 400, h: 300 }
    const anchor = { x: 20, y: 5, w: 60, h: 40 }
    const label = clampLabelRect({ x: 20, y: 0, w: 50, h: 20 }, anchor, bounds)
    expect(label.y).toBeGreaterThanOrEqual(anchor.y + anchor.h)
  })
})

describe('hitTestSmallest', () => {
  it('returns null when the point misses every box', () => {
    expect(hitTestSmallest({ x: 0, y: 0 }, [{ bbox: [10, 10, 5, 5] as BBox }])).toBeNull()
  })

  it('picks the smallest overlapping box when stacked', () => {
    const outer = { id: 'outer', bbox: [0, 0, 100, 100] as BBox }
    const inner = { id: 'inner', bbox: [20, 20, 30, 30] as BBox }
    expect(hitTestSmallest({ x: 25, y: 25 }, [outer, inner])?.id).toBe('inner')
  })
})

describe('fitModeForViewportWidth', () => {
  it('uses cover on mobile widths and contain from the md breakpoint', () => {
    expect(fitModeForViewportWidth(360)).toBe('cover')
    expect(fitModeForViewportWidth(767)).toBe('cover')
    expect(fitModeForViewportWidth(768)).toBe('contain')
    expect(fitModeForViewportWidth(1280)).toBe('contain')
  })
})
