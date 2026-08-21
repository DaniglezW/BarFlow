import type { ReactNode } from 'react'

interface EmptyStateProps {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <p className="text-lg font-semibold text-slate-200">{title}</p>
      {description ? <p className="max-w-md text-sm text-slate-400">{description}</p> : null}
      {action}
    </div>
  )
}
