import { useCallback, useMemo, useState } from 'react'
import type { MoneyCents } from '@/types/models'
import {
  appendDecimalSeparator,
  appendDigitToMoneyInput,
  backspaceMoneyInput,
  calculateChange,
  centsToMoneyString,
  getPaymentShortfall,
  isPaymentSufficient,
  moneyInputToCents,
} from '@/utils/money'

export function useCashInput(totalCents: MoneyCents) {
  const [displayValue, setDisplayValue] = useState('')

  const receivedCents = useMemo(() => moneyInputToCents(displayValue), [displayValue])
  const changeCents = useMemo(
    () => calculateChange(receivedCents, totalCents),
    [receivedCents, totalCents],
  )
  const shortfallCents = useMemo(
    () => getPaymentShortfall(receivedCents, totalCents),
    [receivedCents, totalCents],
  )
  const isSufficient = useMemo(
    () => isPaymentSufficient(receivedCents, totalCents),
    [receivedCents, totalCents],
  )

  const appendDigit = useCallback((digit: string) => {
    setDisplayValue((current) => appendDigitToMoneyInput(current, digit) ?? current)
  }, [])

  const appendSeparator = useCallback(() => {
    setDisplayValue((current) => appendDecimalSeparator(current) ?? current)
  }, [])

  const backspace = useCallback(() => {
    setDisplayValue((current) => backspaceMoneyInput(current))
  }, [])

  const setExactAmount = useCallback(() => {
    setDisplayValue(centsToMoneyString(totalCents))
  }, [totalCents])

  const setQuickAmount = useCallback((cents: MoneyCents) => {
    setDisplayValue(centsToMoneyString(cents))
  }, [])

  const reset = useCallback(() => {
    setDisplayValue('')
  }, [])

  return {
    displayValue,
    receivedCents,
    changeCents,
    shortfallCents,
    isSufficient,
    appendDigit,
    appendSeparator,
    backspace,
    setExactAmount,
    setQuickAmount,
    reset,
  }
}
