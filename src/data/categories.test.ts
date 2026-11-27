import { describe, expect, it } from 'vitest'
import type { Category, CocoClass } from './categories.ts'
import { allClasses, categoryOf, isCocoClass } from './categories.ts'

const EXPECTED: Record<Category, readonly CocoClass[]> = {
  People: ['person'],
  Vehicle: ['bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat'],
  Outdoor: ['traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench'],
  Animal: ['bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe'],
  Accessory: ['backpack', 'umbrella', 'handbag', 'tie', 'suitcase'],
  Sports: [
    'frisbee',
    'skis',
    'snowboard',
    'sports ball',
    'kite',
    'baseball bat',
    'baseball glove',
    'skateboard',
    'surfboard',
    'tennis racket',
  ],
  Kitchen: ['bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl'],
  Food: ['banana', 'apple', 'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake'],
  Furniture: ['chair', 'couch', 'potted plant', 'bed', 'dining table', 'toilet'],
  Electronics: ['tv', 'laptop', 'mouse', 'remote', 'keyboard', 'cell phone'],
  Appliance: ['microwave', 'oven', 'toaster', 'sink', 'refrigerator'],
  Indoor: ['book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier', 'toothbrush'],
}

describe('categories', () => {
  it('lists each of the 80 COCO classes once, in category order', () => {
    const expected = Object.values(EXPECTED).flat()
    expect(expected).toHaveLength(80)
    expect(new Set(expected).size).toBe(80)
    expect(allClasses()).toEqual(expected)
  })

  it('maps every class to its category and rejects names outside the set', () => {
    for (const [category, classes] of Object.entries(EXPECTED) as [Category, readonly CocoClass[]][]) {
      for (const className of classes) {
        expect(isCocoClass(className)).toBe(true)
        expect(categoryOf(className)).toBe(category)
      }
    }
    expect(isCocoClass('hair dryer')).toBe(false)
    expect(isCocoClass('Person')).toBe(false)
  })
})
