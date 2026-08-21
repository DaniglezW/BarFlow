import { forwardRef, type SelectHTMLAttributes, type ReactNode } from 'react'

interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode
  invalid?: boolean
}

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(function SelectInput(
  { className = '', invalid = false, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      aria-invalid={invalid}
      className={[
        'min-h-12 min-w-0 w-full truncate rounded-xl border bg-slate-900 px-3 text-base text-slate-100',
        'focus:outline-none focus:ring-2',
        invalid
          ? 'border-red-500 focus:border-red-400 focus:ring-red-400/30'
          : 'border-slate-700 focus:border-brand-400 focus:ring-brand-400/30',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </select>
  )
})
