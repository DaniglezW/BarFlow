import type { SalePeriod } from '@/types/domain'

export type PaidAccountsFilter = SalePeriod

export function getPaymentMethodLabel(method: 'CASH' | 'CARD' | null): string {
  if (method === 'CASH') {
    return 'Efectivo'
  }
  if (method === 'CARD') {
    return 'Tarjeta'
  }
  return '—'
}

const MAX_TABLE_NUMBER_LENGTH = 12

export function normalizeTableNumber(value: string | null | undefined): string | null {
  if (!value) {
    return null
  }

  const trimmed = value.trim().slice(0, MAX_TABLE_NUMBER_LENGTH)
  return trimmed.length === 0 ? null : trimmed
}

export function formatTableLabel(tableNumber: string | null | undefined): string {
  const normalized = normalizeTableNumber(tableNumber)
  return normalized ? `Mesa ${normalized}` : 'Sin mesa'
}

export function formatAccountItemsPreview(
  items: Array<{ productNameSnapshot: string; quantity: number }>,
  maxItems = 4,
): string {
  if (items.length === 0) {
    return ''
  }

  const sorted = [...items].sort((left, right) => {
    if (right.quantity !== left.quantity) {
      return right.quantity - left.quantity
    }

    return left.productNameSnapshot.localeCompare(right.productNameSnapshot, 'es')
  })

  const visible = sorted.slice(0, maxItems)
  const hiddenCount = sorted.length - visible.length
  const parts = visible.map((item) => `${item.productNameSnapshot} x${item.quantity}`)

  if (hiddenCount > 0) {
    parts.push(`+${hiddenCount}`)
  }

  return parts.join(', ')
}
