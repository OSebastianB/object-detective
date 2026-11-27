import {
  Apple,
  Armchair,
  Car,
  Cat,
  Home,
  Laptop,
  Refrigerator,
  Shirt,
  TreePine,
  Trophy,
  User,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import type { Category } from '../../data/categories.ts'

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  People: User,
  Vehicle: Car,
  Outdoor: TreePine,
  Animal: Cat,
  Accessory: Shirt,
  Sports: Trophy,
  Kitchen: UtensilsCrossed,
  Food: Apple,
  Furniture: Armchair,
  Electronics: Laptop,
  Appliance: Refrigerator,
  Indoor: Home,
}

type CategoryIconProps = {
  category: Category
  size?: number
  className?: string
}

/** Per-category SVG icon (SPEC §12 multimedia — visual objek per kategori). */
export function CategoryIcon({ category, size = 18, className }: CategoryIconProps) {
  const Icon = CATEGORY_ICONS[category]
  return <Icon aria-hidden="true" size={size} className={className} />
}
