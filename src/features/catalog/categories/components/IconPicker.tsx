import { CATEGORY_ICON_OPTIONS, normalizeCategoryIcon } from '@/features/catalog/categories/categoryIcons'

interface IconPickerProps {
  value: string
  onChange: (icon: string) => void
}

export function IconPicker({ value, onChange }: IconPickerProps) {
  const selected = normalizeCategoryIcon(value)

  return (
    <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
      {CATEGORY_ICON_OPTIONS.map((option) => {
        const isActive = option.id === selected
        const Icon = option.icon
        return (
          <button
            key={option.id}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={isActive}
            onClick={() => onChange(option.id)}
            className={[
              'inline-flex h-11 items-center justify-center rounded-xl transition-colors',
              isActive
                ? 'bg-brand-500 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700',
            ].join(' ')}
          >
            <Icon className="h-5 w-5" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}
