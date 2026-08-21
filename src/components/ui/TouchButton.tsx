import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost'
type ButtonSize = 'md' | 'lg' | 'xl'

interface TouchButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  children: ReactNode
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-brand-500 text-white hover:bg-brand-400 active:bg-brand-600 disabled:bg-slate-600 disabled:text-slate-300',
  secondary:
    'bg-slate-700 text-slate-100 hover:bg-slate-600 active:bg-slate-800 disabled:bg-slate-800 disabled:text-slate-500',
  danger:
    'bg-red-700 text-white hover:bg-red-600 active:bg-red-800 disabled:bg-slate-700 disabled:text-slate-500',
  ghost:
    'bg-transparent text-slate-200 hover:bg-slate-800 active:bg-slate-900 disabled:text-slate-500',
}

const sizeClasses: Record<ButtonSize, string> = {
  md: 'min-h-12 px-4 text-base',
  lg: 'min-h-14 px-5 text-lg font-semibold',
  xl: 'min-h-16 px-6 text-xl font-bold',
}

export function TouchButton({
  variant = 'secondary',
  size = 'lg',
  fullWidth = false,
  className = '',
  children,
  type = 'button',
  ...props
}: TouchButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex items-center justify-center rounded-xl border border-transparent',
        'touch-manipulation select-none transition-colors duration-75',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400',
        'disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  )
}
