import {
  addProductLineToAccount,
  changeAccountItemQuantity,
  clearOpenAccount,
  createAccountWithProduct,
  getAccountWithItems,
  listAccountsByStatus,
  listPaidAccountsBetween,
  removeAccountItemLine,
  updateAccountTableNumber,
  type AccountWithItems,
} from '@/repositories/accountRepository'
import { getProductById } from '@/repositories/productRepository'
import { DomainError } from '@/types/errors'
import type { Account } from '@/types/models'
import { getPaidAccountsRange } from '@/utils/dates'
import type { PaidAccountsFilter } from '@/features/accounts/types'
import { normalizeTableNumber } from '@/features/accounts/types'
import { runWithStorageHandling } from '@/services/storageService'

export type { AccountWithItems }

export async function addProductToSale(
  accountId: string | null,
  productId: string,
  tableNumber?: string | null,
): Promise<AccountWithItems> {
  return runWithStorageHandling(async () => {
    const product = await getProductById(productId)
    if (!product || !product.active) {
      throw new DomainError('NOT_FOUND', 'Producto no disponible.')
    }

    const payload = {
      id: product.id,
      name: product.name,
      priceCents: product.priceCents,
    }

    if (accountId) {
      return addProductLineToAccount(accountId, payload)
    }

    return createAccountWithProduct(payload, normalizeTableNumber(tableNumber))
  })
}

export async function getSaleAccount(
  accountId: string | null,
): Promise<AccountWithItems | null> {
  if (!accountId) {
    return null
  }

  const account = await getAccountWithItems(accountId)
  if (!account || account.account.status !== 'OPEN') {
    return null
  }

  return account
}

export async function increaseItemQuantity(
  accountId: string,
  itemId: string,
): Promise<AccountWithItems | null> {
  return runWithStorageHandling(() => changeAccountItemQuantity(accountId, itemId, 1))
}

export async function decreaseItemQuantity(
  accountId: string,
  itemId: string,
): Promise<AccountWithItems | null> {
  return runWithStorageHandling(() => changeAccountItemQuantity(accountId, itemId, -1))
}

export async function removeItemFromAccount(
  accountId: string,
  itemId: string,
): Promise<AccountWithItems | null> {
  return runWithStorageHandling(() => removeAccountItemLine(accountId, itemId))
}

export async function clearAccount(accountId: string): Promise<void> {
  await runWithStorageHandling(() => clearOpenAccount(accountId))
}

export async function listOpenAccounts(): Promise<Account[]> {
  const accounts = await listAccountsByStatus('OPEN')
  return accounts.filter((account) => account.totalCents > 0)
}

export async function listPaidAccounts(filter: PaidAccountsFilter): Promise<Account[]> {
  const { startMs, endMs } = getPaidAccountsRange(filter)
  return listPaidAccountsBetween(startMs, endMs)
}

export async function getAccountDetail(
  accountId: string,
): Promise<AccountWithItems | undefined> {
  return getAccountWithItems(accountId)
}

export async function setAccountTableNumber(
  accountId: string,
  tableNumber: string | null,
): Promise<void> {
  await runWithStorageHandling(() =>
    updateAccountTableNumber(accountId, normalizeTableNumber(tableNumber)),
  )
}
