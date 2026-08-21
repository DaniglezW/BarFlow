import type { Product } from '@/types/models'
import { formatMoney } from '@/utils/money'

interface ProductButtonProps {
  product: Product
  quantityInAccount?: number
  isFlashing?: boolean
  disabled?: boolean
  onPress: (productId: string) => void
}

export function ProductButton({
  product,
  quantityInAccount = 0,
  isFlashing = false,
  disabled = false,
  onPress,
}: ProductButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onPress(product.id)}
      className={[
        'relative flex min-h-[5.5rem] flex-col items-start justify-between rounded-2xl border px-4 py-3 text-left transition-transform duration-75',
        'touch-manipulation disabled:cursor-not-allowed disabled:opacity-50',
        isFlashing
          ? 'scale-[0.98] border-brand-300 bg-brand-500/20'
          : 'border-slate-700 bg-slate-800 hover:border-slate-600 hover:bg-slate-700 active:scale-[0.98]',
      ].join(' ')}
    >
      <span className="line-clamp-2 text-base font-semibold leading-tight text-slate-50">
        {product.name}
      </span>
      <span className="text-lg font-bold text-brand-300">{formatMoney(product.priceCents)}</span>
      {quantityInAccount > 0 ? (
        <span className="absolute right-3 top-3 inline-flex min-h-7 min-w-7 items-center justify-center rounded-full bg-brand-500 px-2 text-xs font-bold text-white">
          ×{quantityInAccount}
        </span>
      ) : null}
    </button>
  )
}
