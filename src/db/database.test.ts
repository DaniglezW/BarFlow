import { describe, expect, it } from 'vitest'
import { BarFlowDatabase } from '@/db/database'
import { SCHEMA_V1 } from '@/db/schema'
import { createSettingsRecord } from '@/types/models'

describe('BarFlowDatabase', () => {
  it('opens with expected tables and indexes', async () => {
    const testDb = new BarFlowDatabase(`BarFlowTest-${crypto.randomUUID()}`)
    await testDb.open()

    expect(testDb.tables.map((table) => table.name).sort()).toEqual(
      ['accountItems', 'accounts', 'categories', 'products', 'settings'].sort(),
    )

    expect(testDb.verno).toBe(4)
    expect(SCHEMA_V1.settings).toBe('&id')

    await testDb.delete()
  })

  it('stores default-like settings record', async () => {
    const testDb = new BarFlowDatabase(`BarFlowSettings-${crypto.randomUUID()}`)
    await testDb.open()

    await testDb.settings.add(createSettingsRecord({ barName: 'Test Bar' }))

    const settings = await testDb.settings.get('app')
    expect(settings?.barName).toBe('Test Bar')
    expect(settings?.nextAccountNumber).toBe(1)

    await testDb.delete()
  })
})
