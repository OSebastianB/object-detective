import type { Category, CocoClass } from '../data/categories.ts'

export type { Category, CocoClass }

export interface Detection {
  className: CocoClass
  score: number
  bbox: [x: number, y: number, w: number, h: number]
}
