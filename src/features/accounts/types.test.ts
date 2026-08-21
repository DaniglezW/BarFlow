import { describe, expect, it } from 'vitest'
import { formatAccountItemsPreview } from '@/features/accounts/types'

describe('formatAccountItemsPreview', () => {
  it('summarizes items by quantity without breaking long lists', () => {
    expect(
      formatAccountItemsPreview([
        { productNameSnapshot: 'Tapa', quantity: 1 },
        { productNameSnapshot: 'Cerveza', quantity: 2 },
        { productNameSnapshot: 'Caña', quantity: 1 },
      ]),
    ).toBe('Cerveza x2, Caña x1, Tapa x1')
  })

  it('caps visible items and shows the remainder', () => {
    const preview = formatAccountItemsPreview(
      [
        { productNameSnapshot: 'Cerveza', quantity: 4 },
        { productNameSnapshot: 'Caña', quantity: 3 },
        { productNameSnapshot: 'Tapa', quantity: 2 },
        { productNameSnapshot: 'Café', quantity: 1 },
        { productNameSnapshot: 'Agua', quantity: 1 },
      ],
      3,
    )

    expect(preview).toBe('Cerveza x4, Caña x3, Tapa x2, +2')
  })
})
