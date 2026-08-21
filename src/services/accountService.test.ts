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

import {
  addProductToSale,
  clearAccount,
  decreaseItemQuantity,
  increaseItemQuantity,
  listOpenAccounts,
  removeItemFromAccount,
} from '@/services/accountService'
import { createCategory } from '@/repositories/categoryRepository'
import { createProduct } from '@/repositories/productRepository'

describe('accountService', () => {
  beforeEach(async () => {
    testDb = new BarFlowDatabase(`BarFlowAccountTest-${crypto.randomUUID()}`)
    await testDb.open()

    await testDb.settings.add(createSettingsRecord({ barName: 'Test' }))
  })

  async function createBeerProduct() {
    const category = await createCategory('Bebidas')
    return createProduct({
      name: 'Cerveza',
      priceCents: 200,
      categoryId: category.id,
    })
  }

  it('creates an open account on first product tap', async () => {
    const product = await createBeerProduct()
    const result = await addProductToSale(null, product.id)

    expect(result.account.status).toBe('OPEN')
    expect(result.account.number).toBe(1)
    expect(result.account.tableNumber).toBeNull()
    expect(result.account.totalCents).toBe(200)
    expect(result.items).toHaveLength(1)
  })

  it('stores the table number on the first product', async () => {
    const product = await createBeerProduct()
    const result = await addProductToSale(null, product.id, ' 7 ')

    expect(result.account.tableNumber).toBe('7')
  })

  it('increments quantity for repeated taps', async () => {
    const product = await createBeerProduct()
    const first = await addProductToSale(null, product.id)
    const second = await addProductToSale(first.account.id, product.id)

    expect(second.items[0].quantity).toBe(2)
    expect(second.account.totalCents).toBe(400)
  })

  it('changes item quantities and removes empty accounts', async () => {
    const product = await createBeerProduct()
    const sale = await addProductToSale(null, product.id)
    const itemId = sale.items[0].id

    const increased = await increaseItemQuantity(sale.account.id, itemId)
    expect(increased?.items[0].quantity).toBe(2)

    const decreased = await decreaseItemQuantity(sale.account.id, itemId)
    expect(decreased?.items[0].quantity).toBe(1)

    const removed = await decreaseItemQuantity(sale.account.id, itemId)
    expect(removed).toBeNull()

    const openAccounts = await listOpenAccounts()
    expect(openAccounts).toHaveLength(0)
  })

  it('removes a line and clears the account', async () => {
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

    const sale = await addProductToSale(null, beer.id)
    await addProductToSale(sale.account.id, coke.id)

    const beerItem = (await testDb.accountItems.toArray()).find((item) => item.productId === beer.id)
    expect(beerItem).toBeDefined()

    const afterRemove = await removeItemFromAccount(sale.account.id, beerItem!.id)
    expect(afterRemove?.items).toHaveLength(1)
    expect(afterRemove?.account.totalCents).toBe(220)

    await clearAccount(sale.account.id)
    expect(await listOpenAccounts()).toHaveLength(0)
  })
})
