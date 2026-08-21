import { describe, expect, it } from 'vitest'
import { validateBackupEnvelope } from '@/utils/backupValidation'
import { BACKUP_FORMAT } from '@/types/backup'

describe('backupValidation', () => {
  it('rejects unknown backup format', () => {
    const result = validateBackupEnvelope({
      format: 'other',
      formatVersion: 1,
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      counts: {},
      payload: {},
    })

    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('accepts minimal valid envelope', () => {
    const now = Date.now()
    const result = validateBackupEnvelope({
      format: BACKUP_FORMAT,
      formatVersion: 1,
      appVersion: '0.1.0',
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      counts: {
        categories: 1,
        products: 0,
        accounts: 0,
        accountItems: 0,
        settings: 1,
      },
      payload: {
        categories: [
          {
            id: 'cat-1',
            name: 'Bebidas',
            sortOrder: 1,
            active: true,
            createdAt: now,
            updatedAt: now,
          },
        ],
        products: [],
        accounts: [],
        accountItems: [],
        settings: [
          {
            id: 'app',
            barName: 'Bar',
            currencyCode: 'EUR',
            theme: 'SYSTEM',
            nextAccountNumber: 1,
            lastBackupAt: null,
            createdAt: now,
            updatedAt: now,
          },
        ],
      },
    })

    expect(result.valid).toBe(true)
  })
})
