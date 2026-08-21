import { describe, expect, it } from 'vitest'
import {
  addCents,
  appendDecimalSeparator,
  appendDigitToMoneyInput,
  backspaceMoneyInput,
  calculateChange,
  calculateSubtotal,
  centsToMoneyString,
  formatMoney,
  getPaymentShortfall,
  isPaymentSufficient,
  moneyInputToCents,
  parseMoneyStringToCents,
  subtractCents,
  sumCents,
} from '@/utils/money'

describe('money utils', () => {
  it('converts euros string to cents', () => {
    expect(parseMoneyStringToCents('2,50')).toBe(250)
    expect(parseMoneyStringToCents('8,50')).toBe(850)
    expect(parseMoneyStringToCents('10')).toBe(1000)
    expect(parseMoneyStringToCents('0,5')).toBe(50)
  })

  it('rejects invalid money strings', () => {
    expect(parseMoneyStringToCents('abc')).toBeNull()
    expect(parseMoneyStringToCents('1,234')).toBeNull()
    expect(parseMoneyStringToCents('-5')).toBeNull()
  })

  it('adds and subtracts cents safely', () => {
    expect(addCents(850, 200)).toBe(1050)
    expect(subtractCents(1000, 850)).toBe(150)
  })

  it('calculates change and payment sufficiency', () => {
    expect(calculateChange(1000, 850)).toBe(150)
    expect(calculateChange(850, 850)).toBe(0)
    expect(calculateChange(800, 850)).toBe(0)
    expect(isPaymentSufficient(1000, 850)).toBe(true)
    expect(isPaymentSufficient(850, 850)).toBe(true)
    expect(isPaymentSufficient(800, 850)).toBe(false)
    expect(getPaymentShortfall(800, 850)).toBe(50)
    expect(getPaymentShortfall(1000, 850)).toBe(0)
  })

  it('calculates subtotals and sums', () => {
    expect(calculateSubtotal(200, 2)).toBe(400)
    expect(sumCents([400, 150, 300])).toBe(850)
  })

  it('formats cents for display', () => {
    expect(centsToMoneyString(850)).toBe('8,50')
    expect(formatMoney(850)).toMatch(/8,50/)
  })

  it('handles keypad input state', () => {
    expect(appendDigitToMoneyInput('', '1')).toBe('1')
    expect(appendDigitToMoneyInput('10', ',')).toBeNull()
    expect(appendDecimalSeparator('10')).toBe('10,')
    expect(appendDigitToMoneyInput('10,5', '0')).toBe('10,50')
    expect(backspaceMoneyInput('10,5')).toBe('10,')
    expect(moneyInputToCents('10,00')).toBe(1000)
  })
})
