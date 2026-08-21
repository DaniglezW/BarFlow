import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BarFlowDatabase } from '@/db/database'
import { createSettingsRecord } from '@/types/models'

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
import { payAccountWithCash } from '@/services/paymentService'
import {
  getDailyStats,
  getPeriodSummary,
  getProductSalesStats,
} from '@/services/statisticsService'
import { createCategory } from '@/repositories/categoryRepository'
import { createProduct } from '@/repositories/productRepository'

describe('statisticsService', () => {
  beforeEach(async () => {
    testDb = new BarFlowDatabase(`BarFlowStatsTest-${crypto.randomUUID()}`)
    await testDb.open()

    await testDb.settings.add(createSettingsRecord({ barName: 'Test' }))
  })

  async function seedCatalog() {
    const category = await createCategory('Bebidas')
    const beer = await createProduct({
      name: 'Cerveza',
      priceCents: 200,
      categoryId: category.id,
    })
    const coke = await createProduct({
      name: 'Coca-Cola',
      priceCents: 220,
      categoryId: category.id,
    })
    return { beer, coke }
  }

  it('returns zeroed daily stats without sales', async () => {
    const stats = await getDailyStats()

    expect(stats).toEqual({
      totalSoldCents: 0,
      paidAccountsCount: 0,
      openAccountsCount: 0,
      totalUnitsSold: 0,
      averageTicketCents: 0,
    })
  })

  it('calculates daily stats from paid accounts', async () => {
    const { beer, coke } = await seedCatalog()

    const first = await addProductToSale(null, beer.id)
    await addProductToSale(first.account.id, beer.id)
    await payAccountWithCash({
      accountId: first.account.id,
      amountReceivedCents: 500,
    })

    const second = await addProductToSale(null, coke.id)
    await payAccountWithCash({
      accountId: second.account.id,
      amountReceivedCents: 220,
    })

    const open = await addProductToSale(null, beer.id)

    const stats = await getDailyStats()

    expect(stats.totalSoldCents).toBe(620)
    expect(stats.paidAccountsCount).toBe(2)
    expect(stats.openAccountsCount).toBe(1)
    expect(stats.totalUnitsSold).toBe(3)
    expect(stats.averageTicketCents).toBe(310)
    expect(open.account.id).toBeTruthy()
  })

  it('builds product ranking for a period', async () => {
    const { beer, coke } = await seedCatalog()

    const beerSale = await addProductToSale(null, beer.id)
    await addProductToSale(beerSale.account.id, beer.id)
    await addProductToSale(beerSale.account.id, beer.id)
    await payAccountWithCash({
      accountId: beerSale.account.id,
      amountReceivedCents: 1000,
    })

    const cokeSale = await addProductToSale(null, coke.id)
    await payAccountWithCash({
      accountId: cokeSale.account.id,
      amountReceivedCents: 220,
    })

    const ranking = await getProductSalesStats('today')

    expect(ranking).toHaveLength(2)
    expect(ranking[0].productId).toBe(beer.id)
    expect(ranking[0].quantitySold).toBe(3)
    expect(ranking[0].revenueCents).toBe(600)
    expect(ranking[1].productId).toBe(coke.id)
  })

  it('summarizes historic periods from paid sales', async () => {
    const { beer } = await seedCatalog()
    const sale = await addProductToSale(null, beer.id)
    await payAccountWithCash({
      accountId: sale.account.id,
      amountReceivedCents: 200,
    })

    const summary = await getPeriodSummary('month')

    expect(summary.totalSoldCents).toBe(200)
    expect(summary.paidAccountsCount).toBe(1)
    expect(summary.totalUnitsSold).toBe(1)
  })
})
