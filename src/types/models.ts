export type MoneyCents = number
export type TimestampMs = number

export type AccountStatus = 'OPEN' | 'PAID'
export type PaymentMethod = 'CASH' | 'CARD'
export type ThemePreference = 'SYSTEM' | 'LIGHT' | 'DARK'

export interface Product {
  id: string
  name: string
  priceCents: MoneyCents
  categoryId: string
  active: boolean
  sortOrder: number
  createdAt: TimestampMs
  updatedAt: TimestampMs
}

export interface Category {
  id: string
  name: string
  icon: string
  sortOrder: number
  active: boolean
  createdAt: TimestampMs
  updatedAt: TimestampMs
}

export interface Account {
  id: string
  number: number
  tableNumber: string | null
  status: AccountStatus
  totalCents: MoneyCents
  createdAt: TimestampMs
  updatedAt: TimestampMs
  paidAt: TimestampMs | null
  paymentMethod: PaymentMethod | null
  amountReceivedCents: MoneyCents | null
  changeGivenCents: MoneyCents | null
}

export interface AccountItem {
  id: string
  accountId: string
  productId: string
  productNameSnapshot: string
  unitPriceCents: MoneyCents
  quantity: number
  subtotalCents: MoneyCents
  createdAt: TimestampMs
}

export interface AppPalette {
  colorBg: string
  colorSurface: string
  colorText: string
  colorAccent: string
}

export interface AppSettings extends AppPalette {
  id: 'app'
  barName: string
  currencyCode: string
  theme: ThemePreference
  nextAccountNumber: number
  lastBackupAt: TimestampMs | null
  createdAt: TimestampMs
  updatedAt: TimestampMs
}

export const SETTINGS_ID = 'app' as const

export const DEFAULT_APP_PALETTE: AppPalette = {
  colorBg: '#020617',
  colorSurface: '#0f172a',
  colorText: '#f8fafc',
  colorAccent: '#0ea5e9',
}

export const LIGHT_APP_PALETTE: AppPalette = {
  colorBg: '#f1f5f9',
  colorSurface: '#ffffff',
  colorText: '#0f172a',
  colorAccent: '#0284c7',
}

export function createSettingsRecord(
  overrides: Partial<Omit<AppSettings, 'id'>> = {},
): AppSettings {
  const now = Date.now()
  return {
    id: SETTINGS_ID,
    barName: 'Mi Bar',
    currencyCode: 'EUR',
    theme: 'SYSTEM',
    ...DEFAULT_APP_PALETTE,
    nextAccountNumber: 1,
    lastBackupAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  }
}

export const DB_SCHEMA_VERSION = 4
