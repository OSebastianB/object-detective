import { formatClassName } from '../lib/format.ts'
import type { Lang, Localized } from '../types/object.ts'
import type { CocoClass } from './categories.ts'
import { allClasses } from './categories.ts'

/**
 * Display names for bounding-box / list labels (SPEC decision 2A).
 * Full object copy lives in objects.json later; these names stay authoritative for short labels.
 */
const CLASS_NAMES: Readonly<Record<CocoClass, Localized>> = {
  person: { en: 'Person', id: 'Orang' },
  bicycle: { en: 'Bicycle', id: 'Sepeda' },
  car: { en: 'Car', id: 'Mobil' },
  motorcycle: { en: 'Motorcycle', id: 'Motor' },
  airplane: { en: 'Airplane', id: 'Pesawat' },
  bus: { en: 'Bus', id: 'Bus' },
  train: { en: 'Train', id: 'Kereta' },
  truck: { en: 'Truck', id: 'Truk' },
  boat: { en: 'Boat', id: 'Perahu' },
  'traffic light': { en: 'Traffic Light', id: 'Lampu Lalu Lintas' },
  'fire hydrant': { en: 'Fire Hydrant', id: 'Hidran' },
  'stop sign': { en: 'Stop Sign', id: 'Rambu Stop' },
  'parking meter': { en: 'Parking Meter', id: 'Meteran Parkir' },
  bench: { en: 'Bench', id: 'Bangku' },
  bird: { en: 'Bird', id: 'Burung' },
  cat: { en: 'Cat', id: 'Kucing' },
  dog: { en: 'Dog', id: 'Anjing' },
  horse: { en: 'Horse', id: 'Kuda' },
  sheep: { en: 'Sheep', id: 'Domba' },
  cow: { en: 'Cow', id: 'Sapi' },
  elephant: { en: 'Elephant', id: 'Gajah' },
  bear: { en: 'Bear', id: 'Beruang' },
  zebra: { en: 'Zebra', id: 'Zebra' },
  giraffe: { en: 'Giraffe', id: 'Jerapah' },
  backpack: { en: 'Backpack', id: 'Ransel' },
  umbrella: { en: 'Umbrella', id: 'Payung' },
  handbag: { en: 'Handbag', id: 'Tas Tangan' },
  tie: { en: 'Tie', id: 'Dasi' },
  suitcase: { en: 'Suitcase', id: 'Koper' },
  frisbee: { en: 'Frisbee', id: 'Frisbee' },
  skis: { en: 'Skis', id: 'Ski' },
  snowboard: { en: 'Snowboard', id: 'Papan Seluncur Salju' },
  'sports ball': { en: 'Sports Ball', id: 'Bola Olahraga' },
  kite: { en: 'Kite', id: 'Layang-layang' },
  'baseball bat': { en: 'Baseball Bat', id: 'Pemukul Baseball' },
  'baseball glove': { en: 'Baseball Glove', id: 'Sarung Tangan Baseball' },
  skateboard: { en: 'Skateboard', id: 'Papan Seluncur' },
  surfboard: { en: 'Surfboard', id: 'Papan Selancar' },
  'tennis racket': { en: 'Tennis Racket', id: 'Raket Tenis' },
  bottle: { en: 'Bottle', id: 'Botol' },
  'wine glass': { en: 'Wine Glass', id: 'Gelas Anggur' },
  cup: { en: 'Cup', id: 'Cangkir' },
  fork: { en: 'Fork', id: 'Garpu' },
  knife: { en: 'Knife', id: 'Pisau' },
  spoon: { en: 'Spoon', id: 'Sendok' },
  bowl: { en: 'Bowl', id: 'Mangkuk' },
  banana: { en: 'Banana', id: 'Pisang' },
  apple: { en: 'Apple', id: 'Apel' },
  sandwich: { en: 'Sandwich', id: 'Sandwich' },
  orange: { en: 'Orange', id: 'Jeruk' },
  broccoli: { en: 'Broccoli', id: 'Brokoli' },
  carrot: { en: 'Carrot', id: 'Wortel' },
  'hot dog': { en: 'Hot Dog', id: 'Hot Dog' },
  pizza: { en: 'Pizza', id: 'Pizza' },
  donut: { en: 'Donut', id: 'Donat' },
  cake: { en: 'Cake', id: 'Kue' },
  chair: { en: 'Chair', id: 'Kursi' },
  couch: { en: 'Couch', id: 'Sofa' },
  'potted plant': { en: 'Potted Plant', id: 'Tanaman Pot' },
  bed: { en: 'Bed', id: 'Tempat Tidur' },
  'dining table': { en: 'Dining Table', id: 'Meja Makan' },
  toilet: { en: 'Toilet', id: 'Toilet' },
  tv: { en: 'TV', id: 'TV' },
  laptop: { en: 'Laptop', id: 'Laptop' },
  mouse: { en: 'Mouse', id: 'Mouse' },
  remote: { en: 'Remote', id: 'Remote' },
  keyboard: { en: 'Keyboard', id: 'Keyboard' },
  'cell phone': { en: 'Cell Phone', id: 'Ponsel' },
  microwave: { en: 'Microwave', id: 'Microwave' },
  oven: { en: 'Oven', id: 'Oven' },
  toaster: { en: 'Toaster', id: 'Pemanggang Roti' },
  sink: { en: 'Sink', id: 'Wastafel' },
  refrigerator: { en: 'Refrigerator', id: 'Kulkas' },
  book: { en: 'Book', id: 'Buku' },
  clock: { en: 'Clock', id: 'Jam' },
  vase: { en: 'Vase', id: 'Vas' },
  scissors: { en: 'Scissors', id: 'Gunting' },
  'teddy bear': { en: 'Teddy Bear', id: 'Boneka Beruang' },
  'hair drier': { en: 'Hair Drier', id: 'Pengering Rambut' },
  toothbrush: { en: 'Toothbrush', id: 'Sikat Gigi' },
}

export function classDisplayName(className: CocoClass, lang: Lang): string {
  const entry = CLASS_NAMES[className]
  if (!entry) return formatClassName(className)
  return entry[lang] || entry.en
}

export function detectionLabel(className: CocoClass, score: number, lang: Lang): string {
  return `${classDisplayName(className, lang)} — ${Math.round(score * 100)}%`
}

/** Used by unit tests to guarantee every COCO class has ID/EN labels. */
export function classNamesCoverage(): { missing: CocoClass[]; count: number } {
  const missing = allClasses().filter((name) => !CLASS_NAMES[name])
  return { missing, count: allClasses().length - missing.length }
}
