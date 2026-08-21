import type { MoneyCents } from '@/types/models'

const DEFAULT_LOCALE = 'es-ES'
const DEFAULT_CURRENCY = 'EUR'

export function isValidMoneyCents(value: number): value is MoneyCents {
  return Number.isSafeInteger(value) && value >= 0
}

export function parseMoneyStringToCents(input: string): MoneyCents | null {
  const normalized = input.trim().replace(',', '.')

  if (normalized === '') {
    return 0
  }

  if (!/^\d+(\.\d{0,2})?$/.test(normalized)) {
    return null
  }

  const [wholePart, decimalPart = ''] = normalized.split('.')
  const centsPart = decimalPart.padEnd(2, '0').slice(0, 2)
  const cents = Number(wholePart) * 100 + Number(centsPart)

  if (!Number.isSafeInteger(cents) || cents < 0) {
    return null
  }

  return cents
}

export function centsToMoneyString(cents: MoneyCents): string {
  const euros = Math.floor(cents / 100)
  const remainder = cents % 100
  return `${euros},${String(remainder).padStart(2, '0')}`
}

export function formatMoney(
  cents: MoneyCents,
  currencyCode = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function addCents(a: MoneyCents, b: MoneyCents): MoneyCents {
  const result = a + b
  if (!isValidMoneyCents(result)) {
    throw new RangeError('Money overflow')
  }
  return result
}

export function subtractCents(a: MoneyCents, b: MoneyCents): MoneyCents {
  const result = a - b
  if (!isValidMoneyCents(result)) {
    throw new RangeError('Money underflow')
  }
  return result
}

export function calculateChange(
  receivedCents: MoneyCents,
  totalCents: MoneyCents,
): MoneyCents {
  if (receivedCents < totalCents) {
    return 0
  }

  return receivedCents - totalCents
}

export function isPaymentSufficient(
  receivedCents: MoneyCents,
  totalCents: MoneyCents,
): boolean {
  return receivedCents >= totalCents
}

export function getPaymentShortfall(
  receivedCents: MoneyCents,
  totalCents: MoneyCents,
): MoneyCents {
  if (receivedCents >= totalCents) {
    return 0
  }

  return totalCents - receivedCents
}

export function calculateSubtotal(
  unitPriceCents: MoneyCents,
  quantity: number,
): MoneyCents {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new RangeError('Invalid quantity')
  }

  const result = unitPriceCents * quantity
  if (!isValidMoneyCents(result)) {
    throw new RangeError('Subtotal overflow')
  }

  return result
}

export function sumCents(values: readonly MoneyCents[]): MoneyCents {
  return values.reduce((total, value) => addCents(total, value), 0)
}

export function appendDigitToMoneyInput(
  current: string,
  digit: string,
): string | null {
  if (!/^\d$/.test(digit)) {
    return null
  }

  if (current.includes(',')) {
    const [, decimals = ''] = current.split(',')
    if (decimals.length >= 2) {
      return null
    }
    return `${current}${digit}`
  }

  if (current === '0') {
    return digit
  }

  return `${current}${digit}`
}

export function appendDecimalSeparator(current: string): string | null {
  if (current.includes(',')) {
    return null
  }

  return current === '' ? '0,' : `${current},`
}

export function backspaceMoneyInput(current: string): string {
  if (current.length <= 1) {
    return ''
  }

  return current.slice(0, -1)
}

export function moneyInputToCents(input: string): MoneyCents {
  return parseMoneyStringToCents(input) ?? 0
}

export function formatAccountNumber(number: number): string {
  return `#${String(number).padStart(3, '0')}`
}
