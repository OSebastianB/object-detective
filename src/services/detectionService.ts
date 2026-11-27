import type { ObjectDetection } from '@tensorflow-models/coco-ssd'
import { createAsyncLock } from '../lib/asyncLock.ts'
import { MAX_DETECT_BOXES } from '../lib/detectionLoop.ts'
import { mapCocoDetectedObjects } from '../lib/mapDetections.ts'
import type { Detection, ModelStatus } from '../types/detection.ts'

export type { ModelStatus }

export type DetectionBackend = 'webgl' | 'cpu'

/** Staged load status — no fake percentages (coco-ssd `load()` has no progress callback). */
export type ModelLoadPhase = 'idle' | 'preparing-backend' | 'downloading-model' | 'ready' | 'error'

export type DetectionErrorCode = 'backend' | 'load' | 'detect' | 'unknown'

export interface DetectionErrorInfo {
  code: DetectionErrorCode
  message: string
  canRetry: boolean
}

export interface ModelLoadInfo {
  phase: ModelLoadPhase
  backend: DetectionBackend | null
  slowBackend: boolean
  error: DetectionErrorInfo | null
}

interface LoadedModel {
  model: ObjectDetection
  backend: DetectionBackend
  slowBackend: boolean
}

const detectLock = createAsyncLock()

let loadPromise: Promise<LoadedModel> | null = null
let loaded: LoadedModel | null = null
let loadInfo: ModelLoadInfo = {
  phase: 'idle',
  backend: null,
  slowBackend: false,
  error: null,
}

const listeners = new Set<(info: ModelLoadInfo) => void>()

export function getModelLoadInfo(): ModelLoadInfo {
  return loadInfo
}

export function subscribeModelLoad(listener: (info: ModelLoadInfo) => void): () => void {
  listeners.add(listener)
  listener(loadInfo)
  return () => {
    listeners.delete(listener)
  }
}

export function modelStatusFromPhase(phase: ModelLoadPhase): ModelStatus {
  if (phase === 'ready') return 'ready'
  if (phase === 'error') return 'error'
  if (phase === 'idle') return 'idle'
  return 'loading'
}

export function resolveModelUrl(envValue: unknown = import.meta.env.VITE_MODEL_URL): string | undefined {
  if (typeof envValue !== 'string') return undefined
  const trimmed = envValue.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function setLoadInfo(next: ModelLoadInfo): void {
  loadInfo = next
  for (const listener of listeners) listener(loadInfo)
}

function toErrorInfo(err: unknown): DetectionErrorInfo {
  if (err && typeof err === 'object' && 'code' in err && 'message' in err && 'canRetry' in err) {
    const info = err as DetectionErrorInfo
    if (
      (info.code === 'backend' || info.code === 'load' || info.code === 'detect' || info.code === 'unknown') &&
      typeof info.message === 'string' &&
      typeof info.canRetry === 'boolean'
    ) {
      return info
    }
  }

  const message = err instanceof Error && err.message ? err.message : 'Failed to load the AI model.'
  return {
    code: 'load',
    message: offlineHint(message),
    canRetry: true,
  }
}

function offlineHint(message: string): string {
  if (/Failed to fetch|NetworkError|Load failed|net::/i.test(message)) {
    return 'Could not download the AI model. Check your internet connection and try again.'
  }
  return message
}

async function initBackends(): Promise<{ backend: DetectionBackend; slowBackend: boolean }> {
  setLoadInfo({
    phase: 'preparing-backend',
    backend: null,
    slowBackend: false,
    error: null,
  })

  const tf = await import('@tensorflow/tfjs-core')
  await import('@tensorflow/tfjs-backend-webgl')
  await import('@tensorflow/tfjs-backend-cpu')

  // Register/initialize both backends up front. coco-ssd switches to CPU for NMS
  // with a non-awaited setBackend(); that only stays sync if CPU is already ready.
  const webglOk = await tf.setBackend('webgl')
  if (webglOk) {
    await tf.setBackend('cpu')
    await tf.setBackend('webgl')
    await tf.ready()
    return { backend: 'webgl', slowBackend: false }
  }

  const cpuOk = await tf.setBackend('cpu')
  if (!cpuOk) {
    throw {
      code: 'backend',
      message: 'No TensorFlow.js backend is available on this device.',
      canRetry: true,
    } satisfies DetectionErrorInfo
  }
  await tf.ready()
  return { backend: 'cpu', slowBackend: true }
}

async function doLoad(): Promise<LoadedModel> {
  try {
    const { backend, slowBackend } = await initBackends()

    setLoadInfo({
      phase: 'downloading-model',
      backend,
      slowBackend,
      error: null,
    })

    const cocoSsd = await import('@tensorflow-models/coco-ssd')
    const modelUrl = resolveModelUrl()
    const model = await cocoSsd.load({
      base: 'lite_mobilenet_v2',
      ...(modelUrl ? { modelUrl } : {}),
    })

    const result: LoadedModel = { model, backend, slowBackend }
    loaded = result
    setLoadInfo({
      phase: 'ready',
      backend,
      slowBackend,
      error: null,
    })
    return result
  } catch (err) {
    loaded = null
    const error = toErrorInfo(err)
    setLoadInfo({
      phase: 'error',
      backend: loadInfo.backend,
      slowBackend: loadInfo.slowBackend,
      error,
    })
    throw error
  }
}

/** Singleton model load. Failed attempts clear the cache so Retry can call again. */
export function loadDetectionModel(): Promise<LoadedModel> {
  if (loaded) return Promise.resolve(loaded)
  if (!loadPromise) {
    loadPromise = doLoad().catch((err) => {
      loadPromise = null
      throw err
    })
  }
  return loadPromise
}

export function resetDetectionModel(): void {
  if (loaded?.model) {
    try {
      loaded.model.dispose()
    } catch {
      // ignore dispose failures on broken models
    }
  }
  loaded = null
  loadPromise = null
  setLoadInfo({
    phase: 'idle',
    backend: null,
    slowBackend: false,
    error: null,
  })
}

export function retryDetectionModel(): Promise<LoadedModel> {
  resetDetectionModel()
  return loadDetectionModel()
}

export async function detectObjects(
  source: HTMLVideoElement | HTMLCanvasElement | ImageData,
  minScore: number,
): Promise<Detection[]> {
  return detectLock.run(async () => {
    const { model } = await loadDetectionModel()
    try {
      const raw = await model.detect(source, MAX_DETECT_BOXES, minScore)
      return mapCocoDetectedObjects(raw)
    } catch (err) {
      throw {
        code: 'detect',
        message: err instanceof Error && err.message ? err.message : 'Object detection failed.',
        canRetry: true,
      } satisfies DetectionErrorInfo
    }
  })
}

/** Exported for unit tests of the shared inference lock. */
export function withDetectionLock<T>(task: () => Promise<T>): Promise<T> {
  return detectLock.run(task)
}
