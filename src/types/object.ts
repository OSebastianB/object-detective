import type { Category, CocoClass } from '../data/categories.ts'

export type Lang = 'id' | 'en'

export type Localized = Record<Lang, string>

export interface Settings {
  lang: Lang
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
