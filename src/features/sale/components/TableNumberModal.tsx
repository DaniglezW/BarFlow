import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { NumericKeypad } from '@/features/payments/components/NumericKeypad'
import { TouchButton } from '@/components/ui/TouchButton'
import { formatTableLabel } from '@/features/accounts/types'

const MAX_TABLE_DIGITS = 4

interface TableNumberModalProps {
  open: boolean
  tableNumber: string
  onClose: () => void
  onConfirm: (tableNumber: string) => void
}

export function TableNumberModal({
  open,
  tableNumber,
  onClose,
  onConfirm,
}: TableNumberModalProps) {
  const [draft, setDraft] = useState(tableNumber)

  useEffect(() => {
    if (open) {
      setDraft(tableNumber)
    }
  }, [open, tableNumber])

  if (!open) {
    return null
  }

  function appendDigit(digit: string) {
    setDraft((current) => {
      const next = `${current}${digit}`.replace(/^0+(?=\d)/, '')
      return next.slice(0, MAX_TABLE_DIGITS)
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-number-title"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Asignar mesa</p>
            <h2 id="table-number-title" className="text-lg font-semibold text-slate-50">
              Número de mesa
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-950 px-4 py-5 text-center">
          <p className="text-4xl font-bold tracking-wide text-slate-50">
            {draft || '—'}
          </p>
          <p className="mt-1 text-sm text-slate-400">{formatTableLabel(draft)}</p>
        </div>

        <NumericKeypad
          onDigit={appendDigit}
          onBackspace={() => setDraft((current) => current.slice(0, -1))}
          onClear={() => setDraft('')}
        />

        <div className="mt-4 grid grid-cols-2 gap-3">
          <TouchButton variant="secondary" fullWidth onClick={onClose}>
            Cancelar
          </TouchButton>
          <TouchButton variant="primary" fullWidth onClick={() => onConfirm(draft)}>
            Guardar
          </TouchButton>
        </div>
      </div>
    </div>
  )
}
