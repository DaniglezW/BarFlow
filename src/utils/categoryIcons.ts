export const CATEGORY_ICON_IDS = [
  'beer',
  'wine',
  'martini',
  'cup-soda',
  'glass-water',
  'coffee',
  'milk',
  'utensils',
  'sandwich',
  'pizza',
  'salad',
  'soup',
  'fish',
  'ice-cream',
  'cake',
  'cookie',
  'popcorn',
  'grape',
  'flame',
  'music',
  'star',
  'tag',
] as const

export type CategoryIconId = (typeof CATEGORY_ICON_IDS)[number]

export const DEFAULT_CATEGORY_ICON: CategoryIconId = 'tag'

const ICON_ID_SET = new Set<string>(CATEGORY_ICON_IDS)

export function isCategoryIconId(value: unknown): value is CategoryIconId {
  return typeof value === 'string' && ICON_ID_SET.has(value)
}

export function normalizeCategoryIcon(value: unknown): CategoryIconId {
  return isCategoryIconId(value) ? value : DEFAULT_CATEGORY_ICON
}
