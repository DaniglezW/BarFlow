import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import type { Account } from '@/types/models'
import { formatAccountNumber, formatMoney } from '@/utils/money'
import { formatTime } from '@/utils/dates'
import { formatTableLabel } from '@/features/accounts/types'
import { TouchIconButton } from '@/components/ui/TouchIconButton'

interface AccountListProps {
  accounts: Array<Account & { itemsPreview?: string }>
  emptyTitle: string
  emptyDescription: string
  showPaidAt?: boolean
  onDeletePending?: (account: Account) => void
}

export function AccountList({
  accounts,
  emptyTitle,
  emptyDescription,
  showPaidAt = false,
  onDeletePending,
}: AccountListProps) {
  if (accounts.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="text-lg font-semibold text-slate-200">{emptyTitle}</p>
        <p className="mt-2 text-sm text-slate-400">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-slate-800">
      {accounts.map((account) => (
        <li key={account.id} className="flex items-stretch">
          <Link
            to={account.status === 'OPEN' ? `/venta/${account.id}` : `/cuentas/${account.id}`}
            className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-900"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-semibold text-slate-100">
                Cuenta {formatAccountNumber(account.number)}
              </p>
              <p className="truncate text-sm text-slate-400">
                {formatTableLabel(account.tableNumber)}
                {' · '}
                {showPaidAt && account.paidAt
                  ? formatTime(account.paidAt)
                  : formatTime(account.createdAt)}
              </p>
              {account.itemsPreview ? (
                <p className="mt-0.5 truncate text-sm text-slate-300" title={account.itemsPreview}>
                  {account.itemsPreview}
                </p>
              ) : null}
            </div>
            <p className="shrink-0 text-xl font-bold text-brand-300">
              {formatMoney(account.totalCents)}
            </p>
          </Link>
          {account.status === 'OPEN' && onDeletePending ? (
            <div className="flex items-center pr-2">
              <TouchIconButton
                label={`Eliminar cuenta ${formatAccountNumber(account.number)}`}
                variant="danger"
                onClick={() => onDeletePending(account)}
              >
                <Trash2 className="h-5 w-5" />
              </TouchIconButton>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
