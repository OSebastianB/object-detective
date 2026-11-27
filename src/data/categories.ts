export const CATEGORIES = {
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
} as const

export type Category = keyof typeof CATEGORIES
export type CocoClass = (typeof CATEGORIES)[Category][number]

const CATEGORY_NAMES = Object.keys(CATEGORIES) as Category[]

const KNOWN_CLASSES = new Set<string>(CATEGORY_NAMES.flatMap((category) => CATEGORIES[category]))

const CATEGORY_BY_CLASS = new Map<CocoClass, Category>(
  CATEGORY_NAMES.flatMap((category) =>
    CATEGORIES[category].map((className) => [className, category] as const),
  ),
)

export function allClasses(): CocoClass[] {
  return CATEGORY_NAMES.flatMap((category) => [...CATEGORIES[category]])
}

export function isCocoClass(value: string): value is CocoClass {
  return KNOWN_CLASSES.has(value)
}

export function categoryOf(className: CocoClass): Category {
  const category = CATEGORY_BY_CLASS.get(className)
  if (!category) {
    throw new Error(`Missing category for ${className}`)
  }
  return category
}
