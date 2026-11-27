import type { Lang } from '../types/object.ts'
import type { CocoClass } from './categories.ts'
import { objectDataReport, objectDisplayName } from './objectDatabase.ts'

/** Display names for bounding-box / list labels (SPEC decision 2A). Sourced from objects.json. */
export function classDisplayName(className: CocoClass, lang: Lang): string {
  return objectDisplayName(className, lang)
}

export function detectionLabel(className: CocoClass, score: number, lang: Lang): string {
  return `${classDisplayName(className, lang)} — ${Math.round(score * 100)}%`
}

/** Used by unit tests to guarantee every COCO class has ID/EN labels. */
export function classNamesCoverage(): { missing: string[]; count: number } {
  const report = objectDataReport()
  return {
    missing: report.missingNames,
    count: report.classCount - report.missingNames.length,
  }
}
