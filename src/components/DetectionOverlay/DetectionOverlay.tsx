import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { detectionLabel } from '../../data/classNames.ts'
import { clearCanvas, drawDetections } from '../../lib/drawDetections.ts'
import {
  elementPointToVideo,
  fitModeForViewportWidth,
  hitTestSmallest,
  objectFitLayout,
  visibleVideoRect,
} from '../../lib/geometry.ts'
import type { Detection } from '../../types/detection.ts'
import type { Lang } from '../../types/object.ts'

export type DetectionSelection = {
  className: Detection['className']
  score: number
}

type DetectionOverlayProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Latest detections; read every paint so the list throttle does not lag boxes. */
  detectionsRef: RefObject<readonly Detection[]>
  mirrored: boolean
  lang: Lang
  active: boolean
  selected: DetectionSelection | null
  onSelect: (selection: DetectionSelection | null) => void
}

function selectedIndexOf(
  detections: readonly Detection[],
  selected: DetectionSelection | null,
): number {
  if (!selected) return -1
  let best = -1
  let bestScore = -1
  detections.forEach((item, index) => {
    if (item.className !== selected.className) return
    if (item.score >= bestScore) {
      best = index
      bestScore = item.score
    }
  })
  return best
}

function syncCanvasSize(canvas: HTMLCanvasElement, video: HTMLVideoElement): boolean {
  const width = video.videoWidth
  const height = video.videoHeight
  if (width <= 0 || height <= 0) return false
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  return true
}

export function DetectionOverlay({
  videoRef,
  detectionsRef,
  mirrored,
  lang,
  active,
  selected,
  onSelect,
}: DetectionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const langRef = useRef(lang)
  const mirroredRef = useRef(mirrored)
  const selectedRef = useRef(selected)

  useEffect(() => {
    langRef.current = lang
  }, [lang])
  useEffect(() => {
    mirroredRef.current = mirrored
  }, [mirrored])
  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  useEffect(() => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return

    const ctx = canvas.getContext('2d')
    if (!active) {
      if (ctx && canvas.width > 0 && canvas.height > 0) {
        clearCanvas(ctx, canvas.width, canvas.height)
      }
      return
    }

    let raf = 0
    let cancelled = false

    const paint = () => {
      if (cancelled) return
      raf = requestAnimationFrame(paint)

      const paintCtx = canvas.getContext('2d')
      if (!paintCtx) return

      if (!syncCanvasSize(canvas, video)) {
        return
      }

      const list = detectionsRef.current
      const content = { width: canvas.width, height: canvas.height }
      const element = {
        width: canvas.clientWidth || content.width,
        height: canvas.clientHeight || content.height,
      }
      const fit = fitModeForViewportWidth(window.innerWidth)
      const { scale } = objectFitLayout(content, element, fit)

      clearCanvas(paintCtx, canvas.width, canvas.height)
      drawDetections(paintCtx, {
        detections: list,
        mirrored: mirroredRef.current,
        videoWidth: canvas.width,
        videoHeight: canvas.height,
        displayScale: scale,
        visibleRect: visibleVideoRect(content, element, fit),
        selectedIndex: selectedIndexOf(list, selectedRef.current),
        labelFor: (d) => detectionLabel(d.className, d.score, langRef.current),
      })
    }

    const onMeta = () => {
      syncCanvasSize(canvas, video)
    }

    video.addEventListener('loadedmetadata', onMeta)
    video.addEventListener('resize', onMeta)
    raf = requestAnimationFrame(paint)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      video.removeEventListener('loadedmetadata', onMeta)
      video.removeEventListener('resize', onMeta)
      const cleanupCtx = canvas.getContext('2d')
      if (cleanupCtx && canvas.width > 0 && canvas.height > 0) {
        clearCanvas(cleanupCtx, canvas.width, canvas.height)
      }
    }
  }, [videoRef, detectionsRef, active])

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active) return
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video || video.videoWidth <= 0) return

    const rect = canvas.getBoundingClientRect()
    const point = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    }
    const content = { width: video.videoWidth, height: video.videoHeight }
    const element = { width: rect.width, height: rect.height }
    const fit = fitModeForViewportWidth(window.innerWidth)
    const videoPoint = elementPointToVideo(point, content, element, fit, mirrored)
    const hit = hitTestSmallest(videoPoint, detectionsRef.current)
    if (!hit) {
      onSelect(null)
      return
    }
    onSelect({ className: hit.className, score: hit.score })
  }

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 h-full w-full object-cover md:object-contain ${active ? 'pointer-events-auto' : 'pointer-events-none'}`}
      aria-hidden={!active}
      onPointerDown={handlePointerDown}
    />
  )
}
