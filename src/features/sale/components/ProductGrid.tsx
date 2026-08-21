import type { Product } from '@/types/models'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ProductButton } from '@/features/sale/components/ProductButton'

interface ProductGridProps {
  products: Product[]
  quantities: Record<string, number>
  flashProductId: string | null
  disabled?: boolean
  onProductPress: (productId: string) => void
}

export function ProductGrid({
  products,
  quantities,
  flashProductId,
  disabled = false,
  onProductPress,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <EmptyState
        title="Sin productos"
        description="Esta categoría no tiene productos activos."
      />
    )
  }

  return (
    <div className="grid grid-cols-2 gap-3 p-3 md:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductButton
          key={product.id}
          product={product}
          quantityInAccount={quantities[product.id] ?? 0}
          isFlashing={flashProductId === product.id}
          disabled={disabled}
          onPress={onProductPress}
        />
      ))}
    </div>
  )
}
