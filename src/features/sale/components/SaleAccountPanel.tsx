import { useState } from 'react'
import type { AccountItem } from '@/types/models'
import { AccountLineItem } from '@/features/accounts/components/AccountLineItem'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { EmptyState } from '@/components/feedback/EmptyState'
import { TouchButton } from '@/components/ui/TouchButton'
import { formatAccountNumber, formatMoney } from '@/utils/money'
import { formatTableLabel } from '@/features/accounts/types'
import { TableNumberModal } from '@/features/sale/components/TableNumberModal'

interface SaleAccountPanelProps {
  accountNumber?: number
  tableNumber?: string
  items: AccountItem[]
  totalCents: number
  compact?: boolean
  editable?: boolean
  disabled?: boolean
  onTableNumberChange?: (value: string) => void
  onIncrease?: (itemId: string) => void
  onDecrease?: (itemId: string) => void
  onRemove?: (itemId: string) => void
  onEmptyAccount?: () => void
  onStartNewAccount?: () => void
  onCharge?: () => void
}

export function SaleAccountPanel({
  accountNumber,
  tableNumber = '',
  items,
  totalCents,
  compact = false,
  editable = true,
  disabled = false,
  onTableNumberChange,
  onIncrease,
  onDecrease,
  onRemove,
  onEmptyAccount,
  onStartNewAccount,
  onCharge,
}: SaleAccountPanelProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false)
  const [tableModalOpen, setTableModalOpen] = useState(false)
  const hasItems = items.length > 0

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <div className="border-b border-slate-800 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Cuenta</p>
          <p className="text-lg font-semibold text-slate-100">
            {accountNumber ? formatAccountNumber(accountNumber) : 'Nueva cuenta'}
          </p>
          {editable ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setTableModalOpen(true)}
              className="mt-3 flex min-h-12 w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-900 px-4 text-left transition-colors hover:bg-slate-800 disabled:opacity-50"
            >
              <span className="text-xs uppercase tracking-wide text-slate-500">Mesa</span>
              <span className="text-base font-semibold text-slate-100">
                {formatTableLabel(tableNumber)}
              </span>
            </button>
          ) : (
            <p className="mt-2 text-base text-slate-200">{formatTableLabel(tableNumber)}</p>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          {!hasItems ? (
            <EmptyState
              title="Cuenta vacía"
              description="Pulsa un producto para empezar la comanda."
            />
          ) : (
            <ul className="divide-y divide-slate-800">
              {items.map((item) => (
                <AccountLineItem
                  key={item.id}
                  item={item}
                  editable={editable}
                  disabled={disabled}
                  onIncrease={onIncrease}
                  onDecrease={onDecrease}
                  onRemove={onRemove}
                />
              ))}
            </ul>
          )}
        </div>

        <div
          className={[
            'border-t border-slate-800 bg-slate-950/80 p-4',
            compact ? 'sticky bottom-0' : '',
          ].join(' ')}
        >
          <div className="mb-3 flex items-end justify-between">
            <span className="text-sm uppercase tracking-wide text-slate-400">Total</span>
            <span className="text-3xl font-bold text-slate-50">{formatMoney(totalCents)}</span>
          </div>

          {editable && onStartNewAccount ? (
            <TouchButton
              variant="secondary"
              size="md"
              fullWidth
              disabled={disabled}
              className="mb-3"
              onClick={onStartNewAccount}
            >
              NUEVA CUENTA
            </TouchButton>
          ) : null}

          {editable && hasItems ? (
            <TouchButton
              variant="ghost"
              size="md"
              fullWidth
              disabled={disabled}
              className="mb-3 border border-red-900/40 text-red-300"
              onClick={() => setConfirmEmpty(true)}
            >
              VACIAR CUENTA
            </TouchButton>
          ) : null}

          <TouchButton
            variant="primary"
            size="xl"
            fullWidth
            disabled={!hasItems || disabled}
            onClick={onCharge}
          >
            COBRAR
          </TouchButton>
        </div>
      </div>

      <TableNumberModal
        open={tableModalOpen}
        tableNumber={tableNumber}
        onClose={() => setTableModalOpen(false)}
        onConfirm={(nextTableNumber) => {
          onTableNumberChange?.(nextTableNumber)
          setTableModalOpen(false)
        }}
      />

      <ConfirmDialog
        open={confirmEmpty}
        title="Vaciar cuenta"
        message="Se eliminarán todos los productos de esta cuenta. Esta acción no se puede deshacer."
        confirmLabel="Vaciar"
        onCancel={() => setConfirmEmpty(false)}
        onConfirm={() => {
          setConfirmEmpty(false)
          onEmptyAccount?.()
        }}
      />
    </>
  )
}
