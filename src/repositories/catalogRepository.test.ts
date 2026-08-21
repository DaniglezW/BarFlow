import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BarFlowDatabase } from '@/db/database'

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
  createCategory,
  listCategories,
  reorderCategory,
  setCategoryActive,
} from '@/repositories/categoryRepository'
import {
  createProduct,
  listProductsByCategory,
  setProductActive,
} from '@/repositories/productRepository'

describe('catalog repositories', () => {
  beforeEach(async () => {
    testDb = new BarFlowDatabase(`BarFlowCatalogTest-${crypto.randomUUID()}`)
    await testDb.open()
  })

  it('creates and lists active categories', async () => {
    await createCategory('Bebidas')
    await createCategory('Comida')

    const categories = await listCategories(true)
    expect(categories).toHaveLength(2)
    expect(categories[0].icon).toBe('tag')
    expect(categories[0].sortOrder).toBeLessThan(categories[1].sortOrder)
  })

  it('creates products scoped to categories and hides inactive ones', async () => {
    const category = await createCategory('Bebidas')
    const product = await createProduct({
      name: 'Cerveza',
      priceCents: 200,
      categoryId: category.id,
    })

    await setProductActive(product.id, false)

    const activeProducts = await listProductsByCategory(category.id, false)
    const allProducts = await listProductsByCategory(category.id, true)

    expect(activeProducts).toHaveLength(0)
    expect(allProducts).toHaveLength(1)
  })

  it('reorders categories', async () => {
    const first = await createCategory('Bebidas')
    const second = await createCategory('Comida')

    await reorderCategory(second.id, 'up')

    const categories = await listCategories(true)
    expect(categories[0].id).toBe(second.id)
    expect(categories[1].id).toBe(first.id)
  })

  it('deactivates categories without deleting them', async () => {
    const category = await createCategory('Copas')
    await setCategoryActive(category.id, false)

    expect(await listCategories(false)).toHaveLength(0)
    expect(await listCategories(true)).toHaveLength(1)
  })
})
