import { TouchButton } from '@/components/ui/TouchButton'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-none"
      >
        <h2 id="confirm-title" className="text-lg font-semibold text-slate-50">
          {title}
        </h2>
        <p className="mt-2 text-sm text-slate-400">{message}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <TouchButton variant="secondary" fullWidth onClick={onCancel}>
            {cancelLabel}
          </TouchButton>
          <TouchButton variant="danger" fullWidth onClick={onConfirm}>
            {confirmLabel}
          </TouchButton>
        </div>
      </div>
    </div>
  )
}
