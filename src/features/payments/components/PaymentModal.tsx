import { useEffect, useState } from 'react'
import { CreditCard, Wallet, X } from 'lucide-react'
import { NumericKeypad } from '@/features/payments/components/NumericKeypad'
import { useCashInput } from '@/features/payments/hooks/useCashInput'
import { payAccountWithCard, payAccountWithCash } from '@/services/paymentService'
import { TouchButton } from '@/components/ui/TouchButton'
import { getErrorMessage } from '@/types/errors'
import type { PaymentMethod } from '@/types/models'
import { formatAccountNumber, formatMoney } from '@/utils/money'
import { formatTableLabel } from '@/features/accounts/types'

interface PaymentModalProps {
  open: boolean
  accountId: string
  accountNumber: number
  tableNumber?: string
  totalCents: number
  onClose: () => void
  onPaid: () => void
}

const quickCashAmounts = [
  { label: '5 €', cents: 500 },
  { label: '10 €', cents: 1000 },
  { label: '20 €', cents: 2000 },
  { label: '50 €', cents: 5000 },
] as const

export function PaymentModal({
  open,
  accountId,
  accountNumber,
  tableNumber,
  totalCents,
  onClose,
  onPaid,
}: PaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('CASH')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cashInput = useCashInput(totalCents)

  useEffect(() => {
    if (open) {
      setMethod('CASH')
      setError(null)
      setIsSubmitting(false)
      cashInput.reset()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, totalCents])

  if (!open) {
    return null
  }

  async function handleConfirmCash() {
    if (!cashInput.isSufficient || isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await payAccountWithCash({
        accountId,
        amountReceivedCents: cashInput.receivedCents,
      })
      onPaid()
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
      setIsSubmitting(false)
    }
  }

  async function handleConfirmCard() {
    if (isSubmitting) {
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      await payAccountWithCard({ accountId })
      onPaid()
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">Cobrar</p>
          <h2 className="text-xl font-bold text-slate-50">
            Cuenta {formatAccountNumber(accountNumber)}
          </h2>
          <p className="text-sm text-slate-400">{formatTableLabel(tableNumber)}</p>
        </div>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onClose}
          className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-200 disabled:opacity-40"
          aria-label="Cerrar"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-auto p-4">
        <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-[1fr_1.1fr]">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <p className="text-sm uppercase tracking-wide text-slate-400">Total</p>
            <p className="mt-1 text-4xl font-bold text-slate-50">{formatMoney(totalCents)}</p>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <TouchButton
                variant={method === 'CASH' ? 'primary' : 'secondary'}
                fullWidth
                disabled={isSubmitting}
                onClick={() => setMethod('CASH')}
              >
                <span className="inline-flex items-center gap-2">
                  <Wallet className="h-5 w-5" aria-hidden />
                  EFECTIVO
                </span>
              </TouchButton>
              <TouchButton
                variant={method === 'CARD' ? 'primary' : 'secondary'}
                fullWidth
                disabled={isSubmitting}
                onClick={() => setMethod('CARD')}
              >
                <span className="inline-flex items-center gap-2">
                  <CreditCard className="h-5 w-5" aria-hidden />
                  TARJETA
                </span>
              </TouchButton>
            </div>

            {method === 'CASH' ? (
              <div className="mt-5 space-y-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Entregado</p>
                  <p className="text-3xl font-bold text-slate-100">
                    {cashInput.displayValue
                      ? `${cashInput.displayValue} €`
                      : formatMoney(0)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">Cambio</p>
                  <p
                    className={[
                      'text-3xl font-bold',
                      cashInput.isSufficient ? 'text-emerald-300' : 'text-amber-300',
                    ].join(' ')}
                  >
                    {formatMoney(cashInput.changeCents)}
                  </p>
                </div>
                {!cashInput.isSufficient && cashInput.receivedCents > 0 ? (
                  <p className="rounded-xl border border-amber-900/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-200">
                    Faltan {formatMoney(cashInput.shortfallCents)}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <p className="text-sm text-slate-300">
                  Se registrará el pago con tarjeta por {formatMoney(totalCents)}. No hay
                  integración con datáfono en esta versión.
                </p>
              </div>
            )}

            {error ? (
              <p className="mt-4 rounded-xl border border-red-900/40 bg-red-950/30 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            ) : null}
          </section>

          {method === 'CASH' ? (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {quickCashAmounts.map((amount) => (
                  <TouchButton
                    key={amount.cents}
                    size="lg"
                    fullWidth
                    disabled={isSubmitting}
                    onClick={() => cashInput.setQuickAmount(amount.cents)}
                  >
                    {amount.label}
                  </TouchButton>
                ))}
              </div>

              <TouchButton
                variant="secondary"
                fullWidth
                disabled={isSubmitting}
                className="mt-2"
                onClick={cashInput.setExactAmount}
              >
                PAGO EXACTO
              </TouchButton>

              <div className="mt-4">
                <NumericKeypad
                  disabled={isSubmitting}
                  onDigit={cashInput.appendDigit}
                  onSeparator={cashInput.appendSeparator}
                  onBackspace={cashInput.backspace}
                />
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <footer className="shrink-0 border-t border-slate-800 bg-slate-950/95 p-4">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3">
          <TouchButton variant="ghost" size="xl" fullWidth disabled={isSubmitting} onClick={onClose}>
            Cancelar
          </TouchButton>
          {method === 'CASH' ? (
            <TouchButton
              variant="primary"
              size="xl"
              fullWidth
              disabled={!cashInput.isSufficient || isSubmitting}
              onClick={() => void handleConfirmCash()}
            >
              {isSubmitting ? 'COBRANDO…' : 'CONFIRMAR PAGO'}
            </TouchButton>
          ) : (
            <TouchButton
              variant="primary"
              size="xl"
              fullWidth
              disabled={isSubmitting}
              onClick={() => void handleConfirmCard()}
            >
              {isSubmitting ? 'COBRANDO…' : 'CONFIRMAR PAGO CON TARJETA'}
            </TouchButton>
          )}
        </div>
      </footer>
    </div>
  )
}
