import { Minus, Plus, Trash2 } from 'lucide-react'
import type { AccountItem } from '@/types/models'
import { TouchIconButton } from '@/components/ui/TouchIconButton'
import { formatMoney } from '@/utils/money'

interface AccountLineItemProps {
  item: AccountItem
  editable?: boolean
  disabled?: boolean
  onIncrease?: (itemId: string) => void
  onDecrease?: (itemId: string) => void
  onRemove?: (itemId: string) => void
}

export function AccountLineItem({
  item,
  editable = false,
  disabled = false,
  onIncrease,
  onDecrease,
  onRemove,
}: AccountLineItemProps) {
  return (
    <li className="px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editable ? (
            <div className="flex items-center gap-2">
              <TouchIconButton
                label="Reducir cantidad"
                disabled={disabled}
                onClick={() => onDecrease?.(item.id)}
              >
                <Minus className="h-5 w-5" />
              </TouchIconButton>
              <span className="min-w-8 text-center text-lg font-bold text-slate-100">
                {item.quantity}
              </span>
              <TouchIconButton
                label="Aumentar cantidad"
                disabled={disabled}
                onClick={() => onIncrease?.(item.id)}
              >
                <Plus className="h-5 w-5" />
              </TouchIconButton>
              <span className="min-w-0 flex-1 truncate font-medium text-slate-100">
                {item.productNameSnapshot}
              </span>
            </div>
          ) : (
            <p className="font-medium text-slate-100">
              {item.quantity} × {item.productNameSnapshot}
            </p>
          )}
          <p className="mt-1 text-sm text-slate-400">
            {formatMoney(item.unitPriceCents)} / ud
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <p className="font-semibold text-slate-100">{formatMoney(item.subtotalCents)}</p>
          {editable ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRemove?.(item.id)}
              className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950/40 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Quitar
            </button>
          ) : null}
        </div>
      </div>
    </li>
  )
}
