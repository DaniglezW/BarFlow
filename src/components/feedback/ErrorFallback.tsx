import { AlertTriangle, RefreshCw } from 'lucide-react'
import { TouchButton } from '@/components/ui/TouchButton'
import { getErrorMessage } from '@/types/errors'

interface ErrorFallbackProps {
  error: unknown
  onRetry?: () => void
}

export function ErrorFallback({ error, onRetry }: ErrorFallbackProps) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <AlertTriangle className="h-10 w-10 text-amber-400" aria-hidden />
      <div>
        <h2 className="text-xl font-semibold text-slate-100">Algo ha fallado</h2>
        <p className="mt-2 max-w-lg text-sm text-slate-400">{getErrorMessage(error)}</p>
      </div>
      {onRetry ? (
        <TouchButton variant="primary" onClick={onRetry}>
          <span className="inline-flex items-center gap-2">
            <RefreshCw className="h-5 w-5" aria-hidden />
            Reintentar
          </span>
        </TouchButton>
      ) : null}
    </div>
  )
}
