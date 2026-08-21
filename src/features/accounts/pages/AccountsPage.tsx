import { useState } from 'react'
import { Panel } from '@/components/layout/Panel'
import { LoadingState } from '@/components/feedback/LoadingState'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { AccountList } from '@/features/accounts/components/AccountList'
import { useOpenAccounts, usePaidAccounts } from '@/features/accounts/hooks/useAccounts'
import type { PaidAccountsFilter } from '@/features/accounts/types'
import { formatTableLabel } from '@/features/accounts/types'
import { clearAccount } from '@/services/accountService'
import type { Account } from '@/types/models'
import { getErrorMessage } from '@/types/errors'
import { formatAccountNumber } from '@/utils/money'

const paidFilters: Array<{ id: PaidAccountsFilter; label: string }> = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'week', label: 'Esta semana' },
  { id: 'month', label: 'Este mes' },
]

export function AccountsPage() {
  const [tab, setTab] = useState<'open' | 'paid'>('open')
  const [paidFilter, setPaidFilter] = useState<PaidAccountsFilter>('today')
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const openAccounts = useOpenAccounts()
  const paidAccounts = usePaidAccounts(paidFilter)

  const isLoading = tab === 'open' ? openAccounts === undefined : paidAccounts === undefined

  async function handleConfirmDelete() {
    if (!accountToDelete || isDeleting) {
      return
    }

    setIsDeleting(true)
    setError(null)

    try {
      await clearAccount(accountToDelete.id)
      setAccountToDelete(null)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <Panel title="Cuentas" className="min-h-0 flex-1">
        <div className="border-b border-slate-800 px-3 py-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab('open')}
              className={[
                'min-h-12 rounded-xl text-sm font-semibold transition-colors',
                tab === 'open' ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-300',
              ].join(' ')}
            >
              Pendientes
            </button>
            <button
              type="button"
              onClick={() => setTab('paid')}
              className={[
                'min-h-12 rounded-xl text-sm font-semibold transition-colors',
                tab === 'paid' ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-300',
              ].join(' ')}
            >
              Pagadas
            </button>
          </div>

          {tab === 'paid' ? (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {paidFilters.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setPaidFilter(filter.id)}
                  className={[
                    'min-h-11 rounded-xl px-3 text-xs font-semibold transition-colors',
                    paidFilter === filter.id
                      ? 'bg-slate-700 text-white'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800',
                  ].join(' ')}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="border-b border-red-900/40 bg-red-950/30 px-4 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <div className="min-h-0 flex-1 overflow-auto">
          {isLoading ? (
            <LoadingState />
          ) : tab === 'open' ? (
            <AccountList
              accounts={openAccounts ?? []}
              emptyTitle="Sin cuentas pendientes"
              emptyDescription="Las cuentas abiertas con productos aparecerán aquí."
              onDeletePending={setAccountToDelete}
            />
          ) : (
            <AccountList
              accounts={paidAccounts ?? []}
              emptyTitle="Sin cuentas pagadas"
              emptyDescription="No hay ventas cerradas en el periodo seleccionado."
              showPaidAt
            />
          )}
        </div>
      </Panel>

      <ConfirmDialog
        open={accountToDelete !== null}
        title="Eliminar cuenta pendiente"
        message={
          accountToDelete
            ? `Se eliminará la cuenta ${formatAccountNumber(accountToDelete.number)} (${formatTableLabel(accountToDelete.tableNumber)}) y todos sus productos. Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel={isDeleting ? 'Eliminando…' : 'Eliminar'}
        onCancel={() => setAccountToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
