import type { Category, CocoClass } from '../data/categories.ts'

export type Lang = 'id' | 'en'

export type Localized = Record<Lang, string>

export interface Settings {
  lang: Lang
  /** Scanner confidence threshold, inclusive range 0.30–0.90. */
  confidence: number
}

export interface ObjectInfo {
  className: CocoClass
  category: Category
  name: Localized
  description: Localized
  uses: Localized
  funFact?: Localized
  isGeneric: boolean
}
