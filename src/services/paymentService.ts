import {
  getAccountWithItems,
  markAccountAsPaid,
  type AccountWithItems,
} from '@/repositories/accountRepository'
import { DomainError } from '@/types/errors'
import type { PaymentMethod } from '@/types/models'
import {
  calculateChange,
  isPaymentSufficient,
  isValidMoneyCents,
} from '@/utils/money'
import { runWithStorageHandling } from '@/services/storageService'

export interface CashPaymentInput {
  accountId: string
  amountReceivedCents: number
}

export interface CardPaymentInput {
  accountId: string
}

export function validateCashPayment(
  amountReceivedCents: number,
  totalCents: number,
): { valid: true } | { valid: false; shortfallCents: number } {
  if (!isValidMoneyCents(amountReceivedCents)) {
    return { valid: false, shortfallCents: totalCents }
  }

  if (!isPaymentSufficient(amountReceivedCents, totalCents)) {
    return {
      valid: false,
      shortfallCents: totalCents - amountReceivedCents,
    }
  }

  return { valid: true }
}

async function getOpenAccountTotal(accountId: string): Promise<number> {
  const accountData = await getAccountWithItems(accountId)
  if (!accountData) {
    throw new DomainError('NOT_FOUND', 'Cuenta no encontrada.')
  }

  if (accountData.account.status !== 'OPEN') {
    throw new DomainError('INVALID_STATE', 'Esta cuenta ya no está pendiente de cobro.')
  }

  if (accountData.items.length === 0) {
    throw new DomainError('INVALID_STATE', 'No se puede cobrar una cuenta vacía.')
  }

  return accountData.account.totalCents
}

export async function payAccountWithCash(
  input: CashPaymentInput,
): Promise<AccountWithItems> {
  const totalCents = await getOpenAccountTotal(input.accountId)
  const validation = validateCashPayment(input.amountReceivedCents, totalCents)

  if (!validation.valid) {
    throw new DomainError(
      'INSUFFICIENT_PAYMENT',
      'El importe recibido es inferior al total de la cuenta.',
    )
  }

  const changeGivenCents = calculateChange(input.amountReceivedCents, totalCents)

  return runWithStorageHandling(() =>
    markAccountAsPaid(input.accountId, {
      paymentMethod: 'CASH',
      amountReceivedCents: input.amountReceivedCents,
      changeGivenCents,
    }),
  )
}

export async function payAccountWithCard(
  input: CardPaymentInput,
): Promise<AccountWithItems> {
  const totalCents = await getOpenAccountTotal(input.accountId)

  return runWithStorageHandling(() =>
    markAccountAsPaid(input.accountId, {
      paymentMethod: 'CARD',
      amountReceivedCents: totalCents,
      changeGivenCents: 0,
    }),
  )
}

export async function payAccount(
  accountId: string,
  method: PaymentMethod,
  amountReceivedCents?: number,
): Promise<AccountWithItems> {
  if (method === 'CARD') {
    return payAccountWithCard({ accountId })
  }

  if (amountReceivedCents === undefined) {
    throw new DomainError('VALIDATION', 'Falta el importe recibido en efectivo.')
  }

  return payAccountWithCash({ accountId, amountReceivedCents })
}
