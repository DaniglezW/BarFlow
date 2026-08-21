import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BarFlowDatabase } from '@/db/database'
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION } from '@/types/backup'
import { DB_SCHEMA_VERSION, createSettingsRecord } from '@/types/models'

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

vi.mock('@/utils/files', () => ({
  downloadJsonFile: vi.fn(),
  downloadTextFile: vi.fn(),
  readFileAsText: vi.fn(),
}))

import { addProductToSale } from '@/services/accountService'
import {
  buildBackupEnvelope,
  exportBackup,
  importBackup,
  parseBackupContent,
} from '@/services/backupService'
import { payAccountWithCash } from '@/services/paymentService'
import { createCategory } from '@/repositories/categoryRepository'
import { createProduct } from '@/repositories/productRepository'
import { getSettings } from '@/repositories/settingsRepository'

describe('backupService', () => {
  beforeEach(async () => {
    testDb = new BarFlowDatabase(`BarFlowBackupTest-${crypto.randomUUID()}`)
    await testDb.open()

    await testDb.settings.add(createSettingsRecord({ barName: 'Test Bar' }))
  })

  async function seedSale() {
    const category = await createCategory('Bebidas')
    const beer = await createProduct({
      name: 'Cerveza',
      priceCents: 200,
      categoryId: category.id,
    })
    const sale = await addProductToSale(null, beer.id)
    await payAccountWithCash({
      accountId: sale.account.id,
      amountReceivedCents: 200,
    })
    return { category, beer }
  }

  it('builds a valid backup envelope with checksum', async () => {
    await seedSale()
    const envelope = await buildBackupEnvelope()

    expect(envelope.format).toBe(BACKUP_FORMAT)
    expect(envelope.formatVersion).toBe(BACKUP_FORMAT_VERSION)
    expect(envelope.schemaVersion).toBe(DB_SCHEMA_VERSION)
    expect(envelope.payload.categories).toHaveLength(1)
    expect(envelope.payload.products).toHaveLength(1)
    expect(envelope.payload.accounts).toHaveLength(1)
    expect(envelope.checksum).toMatch(/^[a-f0-9]{64}$/)
  })

  it('exports backup and updates lastBackupAt', async () => {
    await seedSale()
    await exportBackup()

    const settings = await getSettings()
    expect(settings?.lastBackupAt).not.toBeNull()
  })

  it('restores backup with round-trip', async () => {
    await seedSale()
    const envelope = await buildBackupEnvelope()

    await testDb.delete()
    testDb = new BarFlowDatabase(`BarFlowBackupRestore-${crypto.randomUUID()}`)
    await testDb.open()

    await importBackup(envelope)

    expect(await testDb.categories.count()).toBe(1)
    expect(await testDb.products.count()).toBe(1)
    expect(await testDb.accounts.count()).toBe(1)
    expect(await testDb.accountItems.count()).toBe(1)
    expect(await testDb.settings.count()).toBe(1)
  })

  it('rejects invalid backup content', async () => {
    const result = await parseBackupContent('{ invalid json')
    expect(result.valid).toBe(false)
  })

  it('rejects backup with tampered checksum', async () => {
    await seedSale()
    const envelope = await buildBackupEnvelope()
    const tampered = {
      ...envelope,
      payload: {
        ...envelope.payload,
        categories: [],
      },
    }

    const result = await parseBackupContent(JSON.stringify(tampered))
    expect(result.valid).toBe(false)
  })
})
