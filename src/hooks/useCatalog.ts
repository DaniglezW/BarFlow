import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/database'

export function useActiveCategories() {
  return useLiveQuery(async () => {
    const categories = await db.categories.orderBy('sortOrder').toArray()
    return categories.filter((category) => category.active)
  }, [])
}

export function useAllCategories() {
  return useLiveQuery(() => db.categories.orderBy('sortOrder').toArray(), [])
}

export function useActiveProducts(categoryId: string | null) {
  return useLiveQuery(async () => {
    if (!categoryId) {
      return []
    }

    const products = await db.products
      .where('[categoryId+sortOrder]')
      .between([categoryId, Number.MIN_SAFE_INTEGER], [categoryId, Number.MAX_SAFE_INTEGER])
      .toArray()

    return products.filter((product) => product.active).sort((a, b) => a.sortOrder - b.sortOrder)
  }, [categoryId])
}

export function useAllProducts() {
  return useLiveQuery(() => db.products.orderBy('sortOrder').toArray(), [])
}

export function useAccountWithItems(accountId: string | null) {
  return useLiveQuery(async () => {
    if (!accountId) {
      return null
    }

    const account = await db.accounts.get(accountId)
    if (!account) {
      return null
    }

    const items = await db.accountItems.where('accountId').equals(accountId).toArray()
    return { account, items }
  }, [accountId])
}

export function useSettings() {
  return useLiveQuery(() => db.settings.get('app'), [])
}
