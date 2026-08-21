import type { Category } from '@/types/models'
import { CategoryGlyph } from '@/features/catalog/categories/components/CategoryGlyph'

interface CategorySelectorProps {
  categories: Category[]
  selectedId: string | null
  onSelect: (categoryId: string) => void
  layout?: 'vertical' | 'horizontal'
}

export function CategorySelector({
  categories,
  selectedId,
  onSelect,
  layout = 'vertical',
}: CategorySelectorProps) {
  if (categories.length === 0) {
    return (
      <p className="px-2 py-4 text-sm text-slate-400">
        No hay categorías activas. Configúralas en Catálogo.
      </p>
    )
  }

  const listClassName =
    layout === 'horizontal'
      ? 'flex gap-2 overflow-x-auto pb-1'
      : 'flex flex-col gap-2 p-2'

  return (
    <div className={listClassName}>
      {categories.map((category) => {
        const isActive = category.id === selectedId
        return (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category.id)}
            className={[
              'min-h-14 shrink-0 rounded-xl px-4 py-3 text-left text-sm font-semibold transition-colors duration-75',
              layout === 'horizontal' ? 'min-w-[7.5rem]' : 'w-full',
              isActive
                ? 'bg-brand-500 text-white'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700 active:bg-slate-600',
            ].join(' ')}
          >
            <span className="flex items-center gap-2">
              <CategoryGlyph icon={category.icon} className="h-5 w-5 shrink-0" />
              <span>{category.name}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
