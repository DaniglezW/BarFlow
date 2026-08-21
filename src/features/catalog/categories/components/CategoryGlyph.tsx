import { getCategoryIcon } from '@/features/catalog/categories/categoryIcons'

interface CategoryGlyphProps {
  icon?: string | null
  className?: string
}

export function CategoryGlyph({ icon, className = 'h-5 w-5' }: CategoryGlyphProps) {
  const Icon = getCategoryIcon(icon)
  return <Icon className={className} aria-hidden />
}
