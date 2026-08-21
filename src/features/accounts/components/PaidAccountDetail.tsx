import type { Account, AccountItem } from '@/types/models'
import { AccountLineItem } from '@/features/accounts/components/AccountLineItem'
import { Panel } from '@/components/layout/Panel'
import { getPaymentMethodLabel, formatTableLabel } from '@/features/accounts/types'
import { formatAccountNumber, formatMoney } from '@/utils/money'
import { formatDateTime } from '@/utils/dates'

interface PaidAccountDetailProps {
  account: Account
  items: AccountItem[]
}

export function PaidAccountDetail({ account, items }: PaidAccountDetailProps) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 p-3">
      <Panel title={`Cuenta ${formatAccountNumber(account.number)}`}>
        <div className="space-y-4 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Mesa</p>
              <p className="text-base text-slate-200">{formatTableLabel(account.tableNumber)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Estado</p>
              <p className="text-base font-semibold text-emerald-300">Pagada</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Pagada el</p>
              <p className="text-base text-slate-200">
                {account.paidAt ? formatDateTime(account.paidAt) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Método de pago</p>
              <p className="text-base text-slate-200">
                {getPaymentMethodLabel(account.paymentMethod)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Total</p>
              <p className="text-2xl font-bold text-slate-50">{formatMoney(account.totalCents)}</p>
            </div>
          </div>

          {account.paymentMethod === 'CASH' ? (
            <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Entregado</p>
                <p className="text-base text-slate-200">
                  {formatMoney(account.amountReceivedCents ?? 0)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Cambio</p>
                <p className="text-base text-slate-200">
                  {formatMoney(account.changeGivenCents ?? 0)}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </Panel>

      <Panel title="Productos">
        <ul className="divide-y divide-slate-800">
          {items.map((item) => (
            <AccountLineItem key={item.id} item={item} editable={false} />
          ))}
        </ul>
      </Panel>

      <p className="px-1 text-sm text-slate-500">
        Las cuentas pagadas no se pueden modificar. Para corregir una venta se requerirá una
        acción administrativa en una fase posterior.
      </p>
    </div>
  )
}
