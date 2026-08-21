import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

interface PageHeaderProps {
  title: string
  backTo?: string
  actions?: ReactNode
}

export function PageHeader({ title, backTo = '/configuracion', actions }: PageHeaderProps) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to={backTo}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-200 transition-colors hover:bg-slate-700"
          aria-label="Volver"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="truncate text-xl font-bold text-slate-50">{title}</h1>
      </div>
      {actions}
    </div>
  )
}
