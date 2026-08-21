import type { ReactNode } from 'react'

interface PanelProps {
  title?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export function Panel({ title, actions, children, className = '' }: PanelProps) {
  return (
    <section
      className={[
        'flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80',
        className,
      ].join(' ')}
    >
      {(title || actions) && (
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          {title ? (
            <h2 className="truncate text-sm font-semibold uppercase tracking-wide text-slate-300">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {actions}
        </header>
      )}
      <div className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">{children}</div>
    </section>
  )
}
