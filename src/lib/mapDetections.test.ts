import { describe, expect, it } from 'vitest'
import { mapCocoDetectedObjects } from './mapDetections.ts'

describe('mapCocoDetectedObjects', () => {
  it('maps coco-ssd class/score/bbox into Detection values', () => {
    expect(
      mapCocoDetectedObjects([
        { class: 'bottle', score: 0.91, bbox: [10, 20, 30, 40] },
        { class: 'cup', score: 0.7, bbox: [1, 2, 3, 4] },
      ]),
    ).toEqual([
      { className: 'bottle', score: 0.91, bbox: [10, 20, 30, 40] },
      { className: 'cup', score: 0.7, bbox: [1, 2, 3, 4] },
    ])
  })

  it('drops unknown classes and malformed rows', () => {
    expect(
      mapCocoDetectedObjects([
        { class: 'not-a-coco-class', score: 0.9, bbox: [0, 0, 1, 1] },
        { class: 'person', score: 1.5, bbox: [0, 0, 1, 1] },
        { class: 'person', score: 0.8, bbox: [0, 0, 1] },
        { class: 'person', score: 0.8, bbox: [0, Number.NaN, 1, 1] },
      ]),
    ).toEqual([])
  })
})
