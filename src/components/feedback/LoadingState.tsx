import type { ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'

interface LoadingStateProps {
  label?: string
}

export function LoadingState({ label = 'Cargando…' }: LoadingStateProps) {
  return (
    <div className="flex h-full min-h-40 flex-col items-center justify-center gap-3 text-slate-300">
      <LoaderCircle className="h-8 w-8 animate-spin text-brand-400" aria-hidden />
      <p className="text-sm">{label}</p>
    </div>
  )
}

interface PageLoaderProps {
  children?: ReactNode
}

export function PageLoader({ children }: PageLoaderProps) {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      {children ?? <LoadingState />}
    </div>
  )
}
