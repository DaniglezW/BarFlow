interface ColorSwatchProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function ColorSwatch({ label, value, onChange }: ColorSwatchProps) {
  const pickerValue = /^#[0-9A-Fa-f]{6}$/.test(value) ? value : '#000000'

  return (
    <label className="flex min-w-0 flex-col items-center gap-1.5">
      <span className="relative block h-14 w-full overflow-hidden rounded-2xl border border-slate-700 shadow-inner">
        <input
          type="color"
          value={pickerValue}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
        />
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
    </label>
  )
}
