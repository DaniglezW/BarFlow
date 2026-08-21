import Dexie, { type EntityTable } from 'dexie'
import type { Account, AccountItem, AppSettings, Category, Product } from '@/types/models'
import { createSettingsRecord } from '@/types/models'
import { applyMigrations } from './migrations'
import { clearDemoSeedMarkers, seedDemoData } from './seed'

export class BarFlowDatabase extends Dexie {
  categories!: EntityTable<Category, 'id'>
  products!: EntityTable<Product, 'id'>
  accounts!: EntityTable<Account, 'id'>
  accountItems!: EntityTable<AccountItem, 'id'>
  settings!: EntityTable<AppSettings, 'id'>

  constructor(name = 'BarFlowDB') {
    super(name)
    applyMigrations(this)
  }
}

export const db = new BarFlowDatabase()

export async function initializeDatabase(): Promise<void> {
  await db.open()
  await ensureDefaultSettings()

  if (import.meta.env.DEV) {
    await seedDemoData()
  }
}

async function ensureDefaultSettings(): Promise<void> {
  const settingsCount = await db.settings.count()
  if (settingsCount > 0) {
    return
  }

  await db.settings.add(createSettingsRecord())
}

export async function resetLocalDatabase(): Promise<void> {
  await db.transaction(
    'rw',
    [db.categories, db.products, db.accounts, db.accountItems, db.settings],
    async () => {
      await db.categories.clear()
      await db.products.clear()
      await db.accounts.clear()
      await db.accountItems.clear()
      await db.settings.clear()
    },
  )

  clearDemoSeedMarkers()
  await ensureDefaultSettings()

  if (import.meta.env.DEV) {
    await seedDemoData()
  }
}
