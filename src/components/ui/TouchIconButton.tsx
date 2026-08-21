import type { ReactNode } from 'react'

interface TouchIconButtonProps {
  label: string
  onClick?: () => void
  disabled?: boolean
  variant?: 'default' | 'danger'
  children: ReactNode
}

export function TouchIconButton({
  label,
  onClick,
  disabled = false,
  variant = 'default',
  children,
}: TouchIconButtonProps) {
  const variantClass =
    variant === 'danger'
      ? 'text-red-300 hover:bg-red-950 active:bg-red-900'
      : 'text-slate-200 hover:bg-slate-800 active:bg-slate-900'

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'inline-flex h-12 w-12 items-center justify-center rounded-xl',
        'touch-manipulation transition-colors duration-75',
        'disabled:cursor-not-allowed disabled:opacity-40',
        variantClass,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
