import type {
  Account,
  AccountItem,
  AppSettings,
  Category,
  Product,
} from './models'

export const BACKUP_FORMAT = 'barflow-backup' as const
export const BACKUP_FORMAT_VERSION = 1

export interface BackupCounts {
  categories: number
  products: number
  accounts: number
  accountItems: number
  settings: number
}

export interface BackupPayload {
  categories: Category[]
  products: Product[]
  accounts: Account[]
  accountItems: AccountItem[]
  settings: AppSettings[]
}

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  appVersion: string
  schemaVersion: number
  createdAt: string
  counts: BackupCounts
  payload: BackupPayload
  checksum?: string
}

export interface ImportValidationResult {
  valid: boolean
  errors: string[]
  envelope?: BackupEnvelope
}
