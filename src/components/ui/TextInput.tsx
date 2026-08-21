import { forwardRef, type InputHTMLAttributes } from 'react'

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { className = '', invalid = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid}
      className={[
        'min-h-12 w-full rounded-xl border bg-slate-900 px-4 text-base text-slate-100',
        'placeholder:text-slate-500 focus:outline-none focus:ring-2',
        invalid
          ? 'border-red-500 focus:border-red-400 focus:ring-red-400/30'
          : 'border-slate-700 focus:border-brand-400 focus:ring-brand-400/30',
        className,
      ].join(' ')}
      {...props}
    />
  )
})
