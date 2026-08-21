import { APP_VERSION, MAX_BACKUP_BYTES } from '@/app/constants'
import { db } from '@/db/database'
import { updateSettings } from '@/repositories/settingsRepository'
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  type BackupEnvelope,
  type ImportValidationResult,
} from '@/types/backup'
import { DB_SCHEMA_VERSION, SETTINGS_ID } from '@/types/models'
import { DomainError } from '@/types/errors'
import {
  validateBackupEnvelope,
  verifyBackupChecksum,
} from '@/utils/backupValidation'
import { sha256Hex } from '@/utils/checksum'
import { timestampFilename } from '@/utils/dates'
import { downloadJsonFile } from '@/utils/files'
import { runWithStorageHandling } from '@/services/storageService'

async function readAllBackupData() {
  const [categories, products, accounts, accountItems, settingsRecords] = await Promise.all([
    db.categories.toArray(),
    db.products.toArray(),
    db.accounts.toArray(),
    db.accountItems.toArray(),
    db.settings.where('id').equals(SETTINGS_ID).toArray(),
  ])

  return {
    categories,
    products,
    accounts,
    accountItems,
    settings: settingsRecords,
  }
}

export async function buildBackupEnvelope(): Promise<BackupEnvelope> {
  const payload = await readAllBackupData()
  const checksum = await sha256Hex(JSON.stringify(payload))

  const envelope: BackupEnvelope = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: APP_VERSION,
    schemaVersion: DB_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    counts: {
      categories: payload.categories.length,
      products: payload.products.length,
      accounts: payload.accounts.length,
      accountItems: payload.accountItems.length,
      settings: payload.settings.length,
    },
    payload,
    checksum,
  }

  const validation = validateBackupEnvelope(envelope)
  if (!validation.valid || !validation.envelope) {
    throw new DomainError('VALIDATION', validation.errors.join(' '))
  }

  return validation.envelope
}

export async function exportBackup(): Promise<{ filename: string; envelope: BackupEnvelope }> {
  const envelope = await buildBackupEnvelope()
  const filename = timestampFilename('backup-bar', 'json')

  downloadJsonFile(filename, envelope)

  const now = Date.now()
  await runWithStorageHandling(() => updateSettings({ lastBackupAt: now }))

  return { filename, envelope }
}

export async function parseBackupContent(content: string): Promise<ImportValidationResult> {
  if (content.length > MAX_BACKUP_BYTES) {
    return {
      valid: false,
      errors: ['El archivo supera el tamaño máximo permitido.'],
    }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    return { valid: false, errors: ['El archivo no contiene JSON válido.'] }
  }

  const validation = validateBackupEnvelope(parsed)
  if (!validation.valid || !validation.envelope) {
    return { valid: false, errors: validation.errors }
  }

  const checksumErrors = await verifyBackupChecksum(validation.envelope)
  if (checksumErrors.length > 0) {
    return { valid: false, errors: checksumErrors }
  }

  return {
    valid: true,
    errors: [],
    envelope: validation.envelope,
  }
}

export async function importBackup(envelope: BackupEnvelope): Promise<void> {
  const validation = validateBackupEnvelope(envelope)
  if (!validation.valid || !validation.envelope) {
    throw new DomainError('IMPORT', validation.errors.join(' '))
  }

  const checksumErrors = await verifyBackupChecksum(validation.envelope)
  if (checksumErrors.length > 0) {
    throw new DomainError('IMPORT', checksumErrors.join(' '))
  }

  const { payload } = validation.envelope

  try {
    await runWithStorageHandling(async () => {
      await db.transaction(
        'rw',
        [db.categories, db.products, db.accounts, db.accountItems, db.settings],
        async () => {
          await db.categories.clear()
          await db.products.clear()
          await db.accounts.clear()
          await db.accountItems.clear()
          await db.settings.clear()

          if (payload.categories.length > 0) await db.categories.bulkAdd(payload.categories)
          if (payload.products.length > 0) await db.products.bulkAdd(payload.products)
          if (payload.accounts.length > 0) await db.accounts.bulkAdd(payload.accounts)
          if (payload.accountItems.length > 0) await db.accountItems.bulkAdd(payload.accountItems)
          if (payload.settings.length > 0) await db.settings.bulkAdd(payload.settings)
        },
      )
    })
  } catch (error) {
    if (error instanceof DomainError) {
      throw error
    }

    throw new DomainError(
      'IMPORT',
      error instanceof Error ? error.message : 'No se pudo restaurar la copia de seguridad.',
    )
  }

  const [categories, products, accounts, accountItems, settings] = await Promise.all([
    db.categories.count(),
    db.products.count(),
    db.accounts.count(),
    db.accountItems.count(),
    db.settings.count(),
  ])

  if (
    categories !== payload.categories.length ||
    products !== payload.products.length ||
    accounts !== payload.accounts.length ||
    accountItems !== payload.accountItems.length ||
    settings !== payload.settings.length
  ) {
    throw new DomainError('IMPORT', 'La restauración no coincide con los recuentos esperados.')
  }
}

export function getBackupSummary(envelope: BackupEnvelope): string {
  const { counts } = envelope
  return [
    `${counts.categories} categorías`,
    `${counts.products} productos`,
    `${counts.accounts} cuentas`,
    `${counts.accountItems} líneas`,
  ].join(' · ')
}
