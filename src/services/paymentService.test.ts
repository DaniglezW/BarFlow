import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BarFlowDatabase } from '@/db/database'
import { createSettingsRecord } from '@/types/models'
import { DomainError } from '@/types/errors'

let testDb: BarFlowDatabase

vi.mock('@/db/database', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/db/database')>()
  return {
    ...actual,
    get db() {
      return testDb
    },
  }
})

import { addProductToSale } from '@/services/accountService'
import {
  payAccountWithCard,
  payAccountWithCash,
  validateCashPayment,
} from '@/services/paymentService'
import { createCategory } from '@/repositories/categoryRepository'
import { createProduct } from '@/repositories/productRepository'

describe('paymentService', () => {
  beforeEach(async () => {
    testDb = new BarFlowDatabase(`BarFlowPaymentTest-${crypto.randomUUID()}`)
    await testDb.open()

    await testDb.settings.add(createSettingsRecord({ barName: 'Test' }))
  })

  async function createSale(totalItems = 1) {
    const category = await createCategory('Bebidas')
    const beer = await createProduct({
      name: 'Cerveza',
      priceCents: 200,
      categoryId: category.id,
    })

    let sale = await addProductToSale(null, beer.id)
    for (let index = 1; index < totalItems; index += 1) {
      sale = await addProductToSale(sale.account.id, beer.id)
    }

    return sale
  }

  it('validates exact, over and under cash payments', () => {
    expect(validateCashPayment(850, 850)).toEqual({ valid: true })
    expect(validateCashPayment(1000, 850)).toEqual({ valid: true })
    expect(validateCashPayment(800, 850)).toEqual({ valid: false, shortfallCents: 50 })
  })

  it('pays with cash and stores change', async () => {
    const sale = await createSale(3)
    expect(sale.account.totalCents).toBe(600)

    const paid = await payAccountWithCash({
      accountId: sale.account.id,
      amountReceivedCents: 1000,
    })

    expect(paid.account.status).toBe('PAID')
    expect(paid.account.paymentMethod).toBe('CASH')
    expect(paid.account.amountReceivedCents).toBe(1000)
    expect(paid.account.changeGivenCents).toBe(400)
    expect(paid.account.paidAt).not.toBeNull()
  })

  it('pays exact cash with zero change', async () => {
    const sale = await createSale(2)
    expect(sale.account.totalCents).toBe(400)

    const paid = await payAccountWithCash({
      accountId: sale.account.id,
      amountReceivedCents: 400,
    })

    expect(paid.account.changeGivenCents).toBe(0)
  })

  it('rejects insufficient cash payment', async () => {
    const sale = await createSale(3)

    await expect(
      payAccountWithCash({
        accountId: sale.account.id,
        amountReceivedCents: 500,
      }),
    ).rejects.toMatchObject({
      code: 'INSUFFICIENT_PAYMENT',
    } satisfies Partial<DomainError>)
  })

  it('pays with card using total as received amount', async () => {
    const sale = await createSale(2)

    const paid = await payAccountWithCard({ accountId: sale.account.id })

    expect(paid.account.status).toBe('PAID')
    expect(paid.account.paymentMethod).toBe('CARD')
    expect(paid.account.amountReceivedCents).toBe(400)
    expect(paid.account.changeGivenCents).toBe(0)
  })

  it('prevents paying the same account twice', async () => {
    const sale = await createSale(1)
    await payAccountWithCard({ accountId: sale.account.id })

    await expect(payAccountWithCard({ accountId: sale.account.id })).rejects.toMatchObject({
      code: 'INVALID_STATE',
    })
  })
})
