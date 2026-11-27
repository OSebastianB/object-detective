import type { Lang, Localized, ObjectInfo } from '../types/object.ts'
import type { CocoClass } from './categories.ts'
import { allClasses, categoryOf, isCocoClass } from './categories.ts'
import objectsJson from './objects.json' with { type: 'json' }

/** COCO classes that must ship full bilingual copy (SPEC §6.3). */
export const FULL_CONTENT_CLASSES = [
  'person',
  'bottle',
  'cup',
  'fork',
  'spoon',
  'banana',
  'apple',
  'chair',
  'couch',
  'potted plant',
  'dining table',
  'tv',
  'laptop',
  'mouse',
  'remote',
  'keyboard',
  'cell phone',
  'book',
  'clock',
  'backpack',
] as const satisfies readonly CocoClass[]

export type FullContentClass = (typeof FULL_CONTENT_CLASSES)[number]

type ObjectRecord = {
  name: Localized
  description?: Localized
  uses?: Localized
  funFact?: Localized
}

const FULL_SET = new Set<string>(FULL_CONTENT_CLASSES)

const RECORDS = objectsJson as Record<string, ObjectRecord>

function requireLocalized(value: Localized | undefined, label: string, className: string): Localized {
  if (!value || !value.en.trim() || !value.id.trim()) {
    throw new Error(`objects.json missing ${label} for "${className}"`)
  }
  return { en: value.en.trim(), id: value.id.trim() }
}

function readName(className: CocoClass): Localized {
  const record = RECORDS[className]
  if (!record) {
    throw new Error(`objects.json missing entry for "${className}"`)
  }
  return requireLocalized(record.name, 'name', className)
}

function buildGeneric(className: CocoClass, name: Localized): ObjectInfo {
  const category = categoryOf(className)
  return {
    className,
    category,
    name,
    description: {
      en: `${name.en} is listed under the ${category} category in the local COCO class database used by this app.`,
      id: `${name.id} termasuk kategori ${category} dalam database kelas COCO lokal yang dipakai aplikasi ini.`,
    },
    uses: {
      en: `Generic information for ${name.en} based on its category (${category}). No curated uses are stored for this class.`,
      id: `Informasi generik untuk ${name.id} berdasarkan kategorinya (${category}). Tidak ada kegunaan khusus yang disimpan untuk kelas ini.`,
    },
    isGeneric: true,
  }
}

function buildFull(className: FullContentClass, record: ObjectRecord, name: Localized): ObjectInfo {
  return {
    className,
    category: categoryOf(className),
    name,
    description: requireLocalized(record.description, 'description', className),
    uses: requireLocalized(record.uses, 'uses', className),
    funFact: requireLocalized(record.funFact, 'funFact', className),
    isGeneric: false,
  }
}

const CACHE = new Map<CocoClass, ObjectInfo>()

function buildInfo(className: CocoClass): ObjectInfo {
  const record = RECORDS[className]
  if (!record) {
    throw new Error(`objects.json missing entry for "${className}"`)
  }
  const name = readName(className)
  if (FULL_SET.has(className)) {
    return buildFull(className as FullContentClass, record, name)
  }
  return buildGeneric(className, name)
}

/** Localized short name for labels (bounding boxes, lists). */
export function objectDisplayName(className: CocoClass, lang: Lang): string {
  const name = readName(className)
  return name[lang] || name.en
}

/** Full object copy: curated for 20 classes, generic template otherwise. */
export function getObjectInfo(className: CocoClass): ObjectInfo {
  const cached = CACHE.get(className)
  if (cached) return cached
  const info = buildInfo(className)
  CACHE.set(className, info)
  return info
}

export function isFullContentClass(className: string): className is FullContentClass {
  return FULL_SET.has(className)
}

/** Narration text: name, description, and fun fact when present (SPEC §6.4). */
export function buildNarration(info: ObjectInfo, lang: Lang): string {
  const parts = [info.name[lang], info.description[lang]]
  if (info.funFact?.[lang]) parts.push(info.funFact[lang])
  return parts.filter((part) => part.trim().length > 0).join(' ')
}

export type ObjectDataReport = {
  classCount: number
  missingNames: string[]
  missingFullFields: string[]
  unexpectedFullOnlyKeys: string[]
  unknownKeys: string[]
}

/** Completeness checks used by unit tests. */
export function objectDataReport(): ObjectDataReport {
  const missingNames: string[] = []
  const missingFullFields: string[] = []
  const unexpectedFullOnlyKeys: string[] = []
  const unknownKeys: string[] = []

  for (const key of Object.keys(RECORDS)) {
    if (!isCocoClass(key)) unknownKeys.push(key)
  }

  for (const className of allClasses()) {
    const record = RECORDS[className]
    if (!record?.name?.en?.trim() || !record.name.id?.trim()) {
      missingNames.push(className)
      continue
    }

    const hasDescription = Boolean(record.description?.en?.trim() && record.description.id?.trim())
    const hasUses = Boolean(record.uses?.en?.trim() && record.uses.id?.trim())
    const hasFunFact = Boolean(record.funFact?.en?.trim() && record.funFact.id?.trim())

    if (FULL_SET.has(className)) {
      if (!hasDescription || !hasUses || !hasFunFact) missingFullFields.push(className)
    } else if (hasDescription || hasUses || hasFunFact) {
      unexpectedFullOnlyKeys.push(className)
    }
  }

  return {
    classCount: allClasses().length,
    missingNames,
    missingFullFields,
    unexpectedFullOnlyKeys,
    unknownKeys,
  }
}

/** Fun facts for the 20 curated classes — for review / docs. */
export function listCuratedFunFacts(): Array<{ className: FullContentClass; en: string; id: string }> {
  return FULL_CONTENT_CLASSES.map((className) => {
    const info = getObjectInfo(className)
    if (!info.funFact) {
      throw new Error(`Missing funFact for curated class ${className}`)
    }
    return { className, en: info.funFact.en, id: info.funFact.id }
  })
}
