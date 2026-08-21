import { db } from '@/db/database'
import type { Account, AccountItem, Category, Product } from '@/types/models'
import { SETTINGS_ID } from '@/types/models'
import { createId } from '@/utils/ids'

const DEMO_CATALOG_MARKER = 'barflow.demo.catalog'
const DEMO_SALES_MARKER = 'barflow.demo.sales'

const demoCategories = [
  { name: 'Bebidas', sortOrder: 1, icon: 'beer' },
  { name: 'Cafés', sortOrder: 2, icon: 'coffee' },
  { name: 'Comida', sortOrder: 3, icon: 'utensils' },
  { name: 'Copas', sortOrder: 4, icon: 'wine' },
] as const

const demoProducts = [
  { name: 'Cerveza', priceCents: 200, category: 'Bebidas' },
  { name: 'Coca-Cola', priceCents: 220, category: 'Bebidas' },
  { name: 'Agua', priceCents: 150, category: 'Bebidas' },
  { name: 'Café', priceCents: 150, category: 'Cafés' },
  { name: 'Vino', priceCents: 250, category: 'Copas' },
  { name: 'Tapa', priceCents: 300, category: 'Comida' },
  { name: 'Bocadillo', priceCents: 450, category: 'Comida' },
  { name: 'Hamburguesa', priceCents: 850, category: 'Comida' },
] as const

function hasLocalMarker(key: string): boolean {
  return localStorage.getItem(key) === '1'
}

function setLocalMarker(key: string): void {
  localStorage.setItem(key, '1')
}

async function seedCatalog(): Promise<void> {
  const existingCategories = await db.categories.count()
  if (existingCategories > 0 || hasLocalMarker(DEMO_CATALOG_MARKER)) {
    return
  }

  const now = Date.now()
  const categoryMap = new Map<string, Category>()

  await db.transaction('rw', [db.categories, db.products], async () => {
    for (const categorySeed of demoCategories) {
      const category: Category = {
        id: createId(),
        name: categorySeed.name,
        icon: categorySeed.icon,
        sortOrder: categorySeed.sortOrder,
        active: true,
        createdAt: now,
        updatedAt: now,
      }
      categoryMap.set(category.name, category)
      await db.categories.add(category)
    }

    let productOrder = 1
    for (const productSeed of demoProducts) {
      const category = categoryMap.get(productSeed.category)
      if (!category) {
        continue
      }

      const product: Product = {
        id: createId(),
        name: productSeed.name,
        priceCents: productSeed.priceCents,
        categoryId: category.id,
        active: true,
        sortOrder: productOrder,
        createdAt: now,
        updatedAt: now,
      }
      productOrder += 1
      await db.products.add(product)
    }
  })

  setLocalMarker(DEMO_CATALOG_MARKER)
}

async function seedDemoSales(): Promise<void> {
  if (import.meta.env.VITE_ENABLE_DEMO_SEED !== 'true' || hasLocalMarker(DEMO_SALES_MARKER)) {
    return
  }

  const products = await db.products.toArray()
  const cerveza = products.find((product) => product.name === 'Cerveza')
  const cafe = products.find((product) => product.name === 'Café')
  const tapa = products.find((product) => product.name === 'Tapa')

  if (!cerveza || !cafe || !tapa) {
    return
  }

  const now = Date.now()
  const hour = 60 * 60 * 1000

  await db.transaction('rw', [db.settings, db.accounts, db.accountItems], async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    if (!settings) {
      return
    }

    let nextNumber = settings.nextAccountNumber

    const paidAccount: Account = {
      id: createId(),
      number: nextNumber++,
      tableNumber: '4',
      status: 'PAID',
      totalCents: 850,
      createdAt: now - 3 * hour,
      updatedAt: now - 2 * hour,
      paidAt: now - 2 * hour,
      paymentMethod: 'CASH',
      amountReceivedCents: 1000,
      changeGivenCents: 150,
    }

    const paidItems: AccountItem[] = [
      {
        id: createId(),
        accountId: paidAccount.id,
        productId: cerveza.id,
        productNameSnapshot: cerveza.name,
        unitPriceCents: cerveza.priceCents,
        quantity: 2,
        subtotalCents: 400,
        createdAt: paidAccount.createdAt,
      },
      {
        id: createId(),
        accountId: paidAccount.id,
        productId: cafe.id,
        productNameSnapshot: cafe.name,
        unitPriceCents: cafe.priceCents,
        quantity: 1,
        subtotalCents: 150,
        createdAt: paidAccount.createdAt,
      },
      {
        id: createId(),
        accountId: paidAccount.id,
        productId: tapa.id,
        productNameSnapshot: tapa.name,
        unitPriceCents: tapa.priceCents,
        quantity: 1,
        subtotalCents: 300,
        createdAt: paidAccount.createdAt,
      },
    ]

    const openAccount: Account = {
      id: createId(),
      number: nextNumber++,
      tableNumber: '12',
      status: 'OPEN',
      totalCents: 400,
      createdAt: now - hour,
      updatedAt: now - hour,
      paidAt: null,
      paymentMethod: null,
      amountReceivedCents: null,
      changeGivenCents: null,
    }

    const openItems: AccountItem[] = [
      {
        id: createId(),
        accountId: openAccount.id,
        productId: cerveza.id,
        productNameSnapshot: cerveza.name,
        unitPriceCents: cerveza.priceCents,
        quantity: 2,
        subtotalCents: 400,
        createdAt: openAccount.createdAt,
      },
    ]

    await db.accounts.bulkAdd([paidAccount, openAccount])
    await db.accountItems.bulkAdd([...paidItems, ...openItems])
    await db.settings.update(SETTINGS_ID, {
      nextAccountNumber: nextNumber,
      updatedAt: now,
    })
  })

  setLocalMarker(DEMO_SALES_MARKER)
}

export async function seedDemoData(): Promise<void> {
  if (!import.meta.env.DEV) {
    return
  }

  await seedCatalog()
  await seedDemoSales()
}

export function clearDemoSeedMarkers(): void {
  localStorage.removeItem(DEMO_CATALOG_MARKER)
  localStorage.removeItem(DEMO_SALES_MARKER)
}
