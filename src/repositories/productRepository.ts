import { db } from '@/db/database'
import type { Product } from '@/types/models'
import { createId } from '@/utils/ids'
import { isValidMoneyCents } from '@/utils/money'

export interface ProductInput {
  name: string
  priceCents: number
  categoryId: string
  active?: boolean
}

export async function listProducts(includeInactive = false): Promise<Product[]> {
  const products = await db.products.orderBy('sortOrder').toArray()
  if (includeInactive) {
    return products
  }
  return products.filter((product) => product.active)
}

export async function listProductsByCategory(
  categoryId: string,
  includeInactive = false,
): Promise<Product[]> {
  const products = await db.products
    .where('[categoryId+sortOrder]')
    .between([categoryId, Number.MIN_SAFE_INTEGER], [categoryId, Number.MAX_SAFE_INTEGER])
    .toArray()

  const sorted = products.sort((a, b) => a.sortOrder - b.sortOrder)
  if (includeInactive) {
    return sorted
  }
  return sorted.filter((product) => product.active)
}

export async function getProductById(id: string): Promise<Product | undefined> {
  return db.products.get(id)
}

export async function getNextProductSortOrder(categoryId: string): Promise<number> {
  const products = await listProductsByCategory(categoryId, true)
  const last = products.at(-1)
  return (last?.sortOrder ?? 0) + 1
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const name = input.name.trim()
  if (!name) {
    throw new Error('El nombre del producto es obligatorio.')
  }
  if (!isValidMoneyCents(input.priceCents)) {
    throw new Error('Precio inválido.')
  }

  const category = await db.categories.get(input.categoryId)
  if (!category) {
    throw new Error('La categoría seleccionada no existe.')
  }

  const now = Date.now()
  const product: Product = {
    id: createId(),
    name,
    priceCents: input.priceCents,
    categoryId: input.categoryId,
    active: input.active ?? true,
    sortOrder: await getNextProductSortOrder(input.categoryId),
    createdAt: now,
    updatedAt: now,
  }

  await db.products.add(product)
  return product
}

export async function updateProduct(
  id: string,
  patch: Partial<Pick<Product, 'name' | 'priceCents' | 'categoryId' | 'active' | 'sortOrder'>>,
): Promise<void> {
  if (patch.name !== undefined && !patch.name.trim()) {
    throw new Error('El nombre del producto es obligatorio.')
  }
  if (patch.priceCents !== undefined && !isValidMoneyCents(patch.priceCents)) {
    throw new Error('Precio inválido.')
  }
  if (patch.categoryId) {
    const category = await db.categories.get(patch.categoryId)
    if (!category) {
      throw new Error('La categoría seleccionada no existe.')
    }
  }

  await db.products.update(id, {
    ...patch,
    ...(patch.name ? { name: patch.name.trim() } : {}),
    updatedAt: Date.now(),
  })
}

export async function setProductActive(id: string, active: boolean): Promise<void> {
  await updateProduct(id, { active })
}

export async function reorderProduct(id: string, direction: 'up' | 'down'): Promise<void> {
  const product = await db.products.get(id)
  if (!product) {
    return
  }

  const siblings = await listProductsByCategory(product.categoryId, true)
  const index = siblings.findIndex((item) => item.id === id)
  const swapIndex = direction === 'up' ? index - 1 : index + 1
  if (swapIndex < 0 || swapIndex >= siblings.length) {
    return
  }

  const current = siblings[index]
  const target = siblings[swapIndex]
  const now = Date.now()

  await db.transaction('rw', db.products, async () => {
    await db.products.update(current.id, { sortOrder: target.sortOrder, updatedAt: now })
    await db.products.update(target.id, { sortOrder: current.sortOrder, updatedAt: now })
  })
}

export async function countAccountItemsForProduct(productId: string): Promise<number> {
  return db.accountItems.where('productId').equals(productId).count()
}
