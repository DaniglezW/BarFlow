import type { LucideIcon } from 'lucide-react'
import {
  Beer,
  Cake,
  Coffee,
  Cookie,
  CupSoda,
  Fish,
  Flame,
  GlassWater,
  Grape,
  IceCream,
  Martini,
  Milk,
  Music,
  Pizza,
  Popcorn,
  Salad,
  Sandwich,
  Soup,
  Star,
  Tag,
  UtensilsCrossed,
  Wine,
} from 'lucide-react'
import {
  DEFAULT_CATEGORY_ICON,
  normalizeCategoryIcon,
  type CategoryIconId,
} from '@/utils/categoryIcons'

export { DEFAULT_CATEGORY_ICON, normalizeCategoryIcon }
export type { CategoryIconId }

export const CATEGORY_ICON_OPTIONS: {
  id: CategoryIconId
  label: string
  icon: LucideIcon
}[] = [
  { id: 'beer', label: 'Cerveza', icon: Beer },
  { id: 'wine', label: 'Vino', icon: Wine },
  { id: 'martini', label: 'Copa', icon: Martini },
  { id: 'cup-soda', label: 'Refresco', icon: CupSoda },
  { id: 'glass-water', label: 'Agua', icon: GlassWater },
  { id: 'coffee', label: 'Café', icon: Coffee },
  { id: 'milk', label: 'Lácteo', icon: Milk },
  { id: 'utensils', label: 'Comida', icon: UtensilsCrossed },
  { id: 'sandwich', label: 'Bocadillo', icon: Sandwich },
  { id: 'pizza', label: 'Pizza', icon: Pizza },
  { id: 'salad', label: 'Ensalada', icon: Salad },
  { id: 'soup', label: 'Sopa', icon: Soup },
  { id: 'fish', label: 'Pescado', icon: Fish },
  { id: 'ice-cream', label: 'Postre', icon: IceCream },
  { id: 'cake', label: 'Tarta', icon: Cake },
  { id: 'cookie', label: 'Snack', icon: Cookie },
  { id: 'popcorn', label: 'Palomitas', icon: Popcorn },
  { id: 'grape', label: 'Fruta', icon: Grape },
  { id: 'flame', label: 'Caliente', icon: Flame },
  { id: 'music', label: 'Música', icon: Music },
  { id: 'star', label: 'Destacado', icon: Star },
  { id: 'tag', label: 'General', icon: Tag },
]

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CATEGORY_ICON_OPTIONS.map((option) => [option.id, option.icon]),
)

export function getCategoryIcon(icon: string | null | undefined): LucideIcon {
  return ICON_MAP[normalizeCategoryIcon(icon)] ?? Tag
}
