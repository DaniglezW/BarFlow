import type { ProductSalesStat } from '@/types/domain'
import { formatMoney } from '@/utils/money'

interface ProductRankingListProps {
  products: ProductSalesStat[]
}

export function ProductRankingList({ products }: ProductRankingListProps) {
  if (products.length === 0) {
    return (
      <div className="px-4 py-8 text-center">
        <p className="text-lg font-semibold text-slate-200">Sin ventas de productos</p>
        <p className="mt-2 text-sm text-slate-400">
          Cuando cierres cuentas pagadas, aparecerán aquí.
        </p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-slate-800">
      {products.map((product, index) => (
        <li key={product.productId} className="flex items-center justify-between gap-4 px-4 py-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-slate-500">#{index + 1}</p>
            <p className="truncate text-lg font-semibold text-slate-100">{product.productName}</p>
            <p className="text-sm text-slate-400">{product.quantitySold} unidades</p>
          </div>
          <p className="shrink-0 text-lg font-bold text-brand-300">
            {formatMoney(product.revenueCents)}
          </p>
        </li>
      ))}
    </ul>
  )
}
