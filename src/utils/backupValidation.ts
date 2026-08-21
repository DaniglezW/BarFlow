import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  type BackupEnvelope,
  type BackupPayload,
} from '@/types/backup'
import type {
  Account,
  AccountItem,
  AccountStatus,
  AppSettings,
  Category,
  PaymentMethod,
  Product,
  ThemePreference,
} from '@/types/models'
import { DB_SCHEMA_VERSION, DEFAULT_APP_PALETTE, SETTINGS_ID } from '@/types/models'
import { calculateSubtotal, isValidMoneyCents, sumCents } from '@/utils/money'
import { sha256Hex } from '@/utils/checksum'
import { isHexColor, normalizeHexColor } from '@/utils/brandPalette'
import { normalizeCategoryIcon } from '@/utils/categoryIcons'

const ACCOUNT_STATUSES: AccountStatus[] = ['OPEN', 'PAID']
const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD']
const THEMES: ThemePreference[] = ['SYSTEM', 'LIGHT', 'DARK']

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function pushUniqueIds(ids: Set<string>, id: unknown, label: string, errors: string[]): void {
  if (!isString(id)) {
    errors.push(`${label}: id inválido.`)
    return
  }
  if (ids.has(id)) {
    errors.push(`${label}: id duplicado (${id}).`)
  }
  ids.add(id)
}

function validateCategory(value: unknown, errors: string[]): Category | null {
  if (!isObject(value)) {
    errors.push('Categoría inválida.')
    return null
  }

  const category: Category = {
    id: String(value.id ?? ''),
    name: String(value.name ?? ''),
    icon: normalizeCategoryIcon(value.icon),
    sortOrder: Number(value.sortOrder),
    active: Boolean(value.active),
    createdAt: Number(value.createdAt),
    updatedAt: Number(value.updatedAt),
  }

  if (!isString(category.id)) errors.push('Categoría sin id.')
  if (!isString(category.name)) errors.push(`Categoría ${category.id}: nombre inválido.`)
  if (!Number.isInteger(category.sortOrder)) errors.push(`Categoría ${category.id}: sortOrder inválido.`)
  if (!isBoolean(value.active)) errors.push(`Categoría ${category.id}: active inválido.`)
  if (!isTimestamp(category.createdAt) || !isTimestamp(category.updatedAt)) {
    errors.push(`Categoría ${category.id}: timestamps inválidos.`)
  }

  return category
}

function validateProduct(value: unknown, categoryIds: Set<string>, errors: string[]): Product | null {
  if (!isObject(value)) {
    errors.push('Producto inválido.')
    return null
  }

  const product: Product = {
    id: String(value.id ?? ''),
    name: String(value.name ?? ''),
    priceCents: Number(value.priceCents),
    categoryId: String(value.categoryId ?? ''),
    active: Boolean(value.active),
    sortOrder: Number(value.sortOrder),
    createdAt: Number(value.createdAt),
    updatedAt: Number(value.updatedAt),
  }

  if (!isString(product.id)) errors.push('Producto sin id.')
  if (!isString(product.name)) errors.push(`Producto ${product.id}: nombre inválido.`)
  if (!isValidMoneyCents(product.priceCents)) errors.push(`Producto ${product.id}: precio inválido.`)
  if (!categoryIds.has(product.categoryId)) {
    errors.push(`Producto ${product.id}: categoría inexistente (${product.categoryId}).`)
  }
  if (!Number.isInteger(product.sortOrder)) errors.push(`Producto ${product.id}: sortOrder inválido.`)
  if (!isTimestamp(product.createdAt) || !isTimestamp(product.updatedAt)) {
    errors.push(`Producto ${product.id}: timestamps inválidos.`)
  }

  return product
}

function validateAccount(value: unknown, errors: string[]): Account | null {
  if (!isObject(value)) {
    errors.push('Cuenta inválida.')
    return null
  }

  const tableNumberRaw = value.tableNumber
  let tableNumber: string | null = null
  if (tableNumberRaw === undefined || tableNumberRaw === null || tableNumberRaw === '') {
    tableNumber = null
  } else if (typeof tableNumberRaw === 'string') {
    tableNumber = tableNumberRaw.trim().slice(0, 12) || null
  } else {
    errors.push(`Cuenta ${String(value.id ?? '')}: mesa inválida.`)
  }

  const account: Account = {
    id: String(value.id ?? ''),
    number: Number(value.number),
    tableNumber,
    status: value.status as AccountStatus,
    totalCents: Number(value.totalCents),
    createdAt: Number(value.createdAt),
    updatedAt: Number(value.updatedAt),
    paidAt: value.paidAt === null ? null : Number(value.paidAt),
    paymentMethod: value.paymentMethod === null ? null : (value.paymentMethod as PaymentMethod),
    amountReceivedCents:
      value.amountReceivedCents === null ? null : Number(value.amountReceivedCents),
    changeGivenCents: value.changeGivenCents === null ? null : Number(value.changeGivenCents),
  }

  if (!isString(account.id)) errors.push('Cuenta sin id.')
  if (!Number.isInteger(account.number) || account.number <= 0) {
    errors.push(`Cuenta ${account.id}: number inválido.`)
  }
  if (!ACCOUNT_STATUSES.includes(account.status)) {
    errors.push(`Cuenta ${account.id}: status inválido.`)
  }
  if (!isValidMoneyCents(account.totalCents)) {
    errors.push(`Cuenta ${account.id}: total inválido.`)
  }
  if (!isTimestamp(account.createdAt) || !isTimestamp(account.updatedAt)) {
    errors.push(`Cuenta ${account.id}: timestamps inválidos.`)
  }

  if (account.status === 'OPEN') {
    if (account.paidAt !== null || account.paymentMethod !== null) {
      errors.push(`Cuenta ${account.id}: campos de pago inconsistentes para OPEN.`)
    }
  }

  if (account.status === 'PAID') {
    if (!isTimestamp(account.paidAt ?? NaN)) {
      errors.push(`Cuenta ${account.id}: paidAt inválido.`)
    }
    if (!account.paymentMethod || !PAYMENT_METHODS.includes(account.paymentMethod)) {
      errors.push(`Cuenta ${account.id}: paymentMethod inválido.`)
    }
    if (!isValidMoneyCents(account.amountReceivedCents ?? NaN)) {
      errors.push(`Cuenta ${account.id}: amountReceivedCents inválido.`)
    }
    if (!isValidMoneyCents(account.changeGivenCents ?? NaN)) {
      errors.push(`Cuenta ${account.id}: changeGivenCents inválido.`)
    }
    if ((account.amountReceivedCents ?? 0) < account.totalCents) {
      errors.push(`Cuenta ${account.id}: pago insuficiente.`)
    }
  }

  return account
}

function validateAccountItem(
  value: unknown,
  accountIds: Set<string>,
  errors: string[],
): AccountItem | null {
  if (!isObject(value)) {
    errors.push('AccountItem inválido.')
    return null
  }

  const item: AccountItem = {
    id: String(value.id ?? ''),
    accountId: String(value.accountId ?? ''),
    productId: String(value.productId ?? ''),
    productNameSnapshot: String(value.productNameSnapshot ?? ''),
    unitPriceCents: Number(value.unitPriceCents),
    quantity: Number(value.quantity),
    subtotalCents: Number(value.subtotalCents),
    createdAt: Number(value.createdAt),
  }

  if (!isString(item.id)) errors.push('AccountItem sin id.')
  if (!accountIds.has(item.accountId)) {
    errors.push(`AccountItem ${item.id}: cuenta inexistente (${item.accountId}).`)
  }
  if (!isString(item.productNameSnapshot)) {
    errors.push(`AccountItem ${item.id}: snapshot inválido.`)
  }
  if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
    errors.push(`AccountItem ${item.id}: quantity inválida.`)
  }
  if (!isValidMoneyCents(item.unitPriceCents) || !isValidMoneyCents(item.subtotalCents)) {
    errors.push(`AccountItem ${item.id}: importes inválidos.`)
  }
  if (!isTimestamp(item.createdAt)) {
    errors.push(`AccountItem ${item.id}: createdAt inválido.`)
  }

  try {
    const expected = calculateSubtotal(item.unitPriceCents, item.quantity)
    if (expected !== item.subtotalCents) {
      errors.push(`AccountItem ${item.id}: subtotal incoherente.`)
    }
  } catch {
    errors.push(`AccountItem ${item.id}: subtotal no calculable.`)
  }

  return item
}

function readBrandColor(
  value: unknown,
  fallback: string,
  field: string,
  errors: string[],
): string {
  if (value === undefined || value === null || value === '') {
    return fallback
  }
  if (!isHexColor(value)) {
    errors.push(`Settings: ${field} inválido.`)
    return fallback
  }
  return normalizeHexColor(value)
}

function validateSettings(value: unknown, errors: string[]): AppSettings | null {
  if (!isObject(value)) {
    errors.push('Settings inválidos.')
    return null
  }

  const colorBg = readBrandColor(value.colorBg, DEFAULT_APP_PALETTE.colorBg, 'colorBg', errors)
  const colorSurface = readBrandColor(
    value.colorSurface,
    DEFAULT_APP_PALETTE.colorSurface,
    'colorSurface',
    errors,
  )
  const colorText = readBrandColor(value.colorText, DEFAULT_APP_PALETTE.colorText, 'colorText', errors)
  const colorAccent = readBrandColor(
    value.colorAccent ?? value.brandPrimary,
    DEFAULT_APP_PALETTE.colorAccent,
    'colorAccent',
    errors,
  )

  const settings: AppSettings = {
    id: SETTINGS_ID,
    barName: String(value.barName ?? ''),
    currencyCode: String(value.currencyCode ?? ''),
    theme: value.theme as ThemePreference,
    colorBg,
    colorSurface,
    colorText,
    colorAccent,
    nextAccountNumber: Number(value.nextAccountNumber),
    lastBackupAt: value.lastBackupAt === null ? null : Number(value.lastBackupAt),
    createdAt: Number(value.createdAt),
    updatedAt: Number(value.updatedAt),
  }

  if (value.id !== SETTINGS_ID) {
    errors.push('Settings: id debe ser "app".')
  }
  if (!isString(settings.barName)) errors.push('Settings: barName inválido.')
  if (!isString(settings.currencyCode)) errors.push('Settings: currencyCode inválido.')
  if (!THEMES.includes(settings.theme)) errors.push('Settings: theme inválido.')
  if (!Number.isInteger(settings.nextAccountNumber) || settings.nextAccountNumber <= 0) {
    errors.push('Settings: nextAccountNumber inválido.')
  }
  if (settings.lastBackupAt !== null && !isTimestamp(settings.lastBackupAt)) {
    errors.push('Settings: lastBackupAt inválido.')
  }
  if (!isTimestamp(settings.createdAt) || !isTimestamp(settings.updatedAt)) {
    errors.push('Settings: timestamps inválidos.')
  }

  return settings
}

export function validateBackupPayload(payload: unknown): {
  valid: boolean
  errors: string[]
  payload?: BackupPayload
} {
  const errors: string[] = []

  if (!isObject(payload)) {
    return { valid: false, errors: ['Payload inválido.'] }
  }

  const categoriesRaw = payload.categories
  const productsRaw = payload.products
  const accountsRaw = payload.accounts
  const accountItemsRaw = payload.accountItems
  const settingsRaw = payload.settings

  if (
    !Array.isArray(categoriesRaw) ||
    !Array.isArray(productsRaw) ||
    !Array.isArray(accountsRaw) ||
    !Array.isArray(accountItemsRaw) ||
    !Array.isArray(settingsRaw)
  ) {
    return { valid: false, errors: ['Payload incompleto o con tipos incorrectos.'] }
  }

  const categoryIds = new Set<string>()
  const productIds = new Set<string>()
  const accountIds = new Set<string>()
  const itemIds = new Set<string>()

  const categories: Category[] = []
  for (const entry of categoriesRaw) {
    const category = validateCategory(entry, errors)
    if (category) {
      pushUniqueIds(categoryIds, category.id, 'Categoría', errors)
      categories.push(category)
    }
  }

  const products: Product[] = []
  for (const entry of productsRaw) {
    const product = validateProduct(entry, categoryIds, errors)
    if (product) {
      pushUniqueIds(productIds, product.id, 'Producto', errors)
      products.push(product)
    }
  }

  const accounts: Account[] = []
  const accountNumbers = new Set<number>()
  for (const entry of accountsRaw) {
    const account = validateAccount(entry, errors)
    if (account) {
      pushUniqueIds(accountIds, account.id, 'Cuenta', errors)
      if (accountNumbers.has(account.number)) {
        errors.push(`Cuenta ${account.id}: number duplicado (${account.number}).`)
      }
      accountNumbers.add(account.number)
      accounts.push(account)
    }
  }

  const accountItems: AccountItem[] = []
  const itemsByAccount = new Map<string, AccountItem[]>()
  for (const entry of accountItemsRaw) {
    const item = validateAccountItem(entry, accountIds, errors)
    if (item) {
      pushUniqueIds(itemIds, item.id, 'AccountItem', errors)
      accountItems.push(item)
      const list = itemsByAccount.get(item.accountId) ?? []
      list.push(item)
      itemsByAccount.set(item.accountId, list)
    }
  }

  for (const account of accounts) {
    const items = itemsByAccount.get(account.id) ?? []
    const computedTotal = sumCents(items.map((item) => item.subtotalCents))
    if (items.length === 0 && account.totalCents !== 0) {
      errors.push(`Cuenta ${account.id}: sin líneas pero total distinto de cero.`)
    }
    if (items.length > 0 && computedTotal !== account.totalCents) {
      errors.push(`Cuenta ${account.id}: total no coincide con sus líneas.`)
    }
  }

  const settingsList: AppSettings[] = []
  for (const entry of settingsRaw) {
    const settings = validateSettings(entry, errors)
    if (settings) {
      settingsList.push(settings)
    }
  }

  if (settingsList.length !== 1) {
    errors.push('Debe existir exactamente un registro de configuración (id="app").')
  }

  const maxAccountNumber = accounts.reduce((max, account) => Math.max(max, account.number), 0)
  const appSettings = settingsList[0]
  if (appSettings && appSettings.nextAccountNumber <= maxAccountNumber) {
    errors.push('nextAccountNumber debe ser mayor que cualquier número de cuenta existente.')
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  return {
    valid: true,
    errors: [],
    payload: {
      categories,
      products,
      accounts,
      accountItems,
      settings: settingsList,
    },
  }
}

export function validateBackupEnvelope(raw: unknown): {
  valid: boolean
  errors: string[]
  envelope?: BackupEnvelope
} {
  const errors: string[] = []

  if (!isObject(raw)) {
    return { valid: false, errors: ['Archivo JSON inválido.'] }
  }

  if (raw.format !== BACKUP_FORMAT) {
    errors.push('Formato de backup no reconocido.')
  }

  const formatVersion = Number(raw.formatVersion)
  if (!Number.isInteger(formatVersion) || formatVersion < 1 || formatVersion > BACKUP_FORMAT_VERSION) {
    errors.push('Versión de formato incompatible.')
  }

  const schemaVersion = Number(raw.schemaVersion)
  if (!Number.isInteger(schemaVersion) || schemaVersion > DB_SCHEMA_VERSION) {
    errors.push('Versión de esquema incompatible.')
  }

  if (typeof raw.createdAt !== 'string' || Number.isNaN(Date.parse(raw.createdAt))) {
    errors.push('Fecha de creación inválida.')
  }

  if (!isObject(raw.counts) || !isObject(raw.payload)) {
    errors.push('Estructura de backup incompleta.')
  }

  const payloadResult = validateBackupPayload(raw.payload)
  errors.push(...payloadResult.errors)

  if (!payloadResult.payload || !isObject(raw.counts)) {
    return { valid: false, errors }
  }

  const expected = payloadResult.payload
  if (Number(raw.counts.categories) !== expected.categories.length) errors.push('Recuento de categorías incorrecto.')
  if (Number(raw.counts.products) !== expected.products.length) errors.push('Recuento de productos incorrecto.')
  if (Number(raw.counts.accounts) !== expected.accounts.length) errors.push('Recuento de cuentas incorrecto.')
  if (Number(raw.counts.accountItems) !== expected.accountItems.length) {
    errors.push('Recuento de líneas incorrecto.')
  }
  if (Number(raw.counts.settings) !== expected.settings.length) errors.push('Recuento de settings incorrecto.')

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  const envelope: BackupEnvelope = {
    format: BACKUP_FORMAT,
    formatVersion,
    appVersion: String(raw.appVersion ?? ''),
    schemaVersion,
    createdAt: String(raw.createdAt),
    counts: {
      categories: expected.categories.length,
      products: expected.products.length,
      accounts: expected.accounts.length,
      accountItems: expected.accountItems.length,
      settings: expected.settings.length,
    },
    payload: expected,
    checksum: typeof raw.checksum === 'string' ? raw.checksum : undefined,
  }

  return { valid: true, errors: [], envelope }
}

export async function verifyBackupChecksum(envelope: BackupEnvelope): Promise<string[]> {
  if (!envelope.checksum) {
    return []
  }

  const computed = await sha256Hex(JSON.stringify(envelope.payload))
  if (computed !== envelope.checksum) {
    return ['Checksum inválido: el archivo puede estar corrupto.']
  }

  return []
}
