import { db } from '@/db/database'
import type { Account, AccountItem, AccountStatus } from '@/types/models'
import { SETTINGS_ID } from '@/types/models'
import { createId } from '@/utils/ids'
import { calculateSubtotal, sumCents } from '@/utils/money'

export interface AccountWithItems {
  account: Account
  items: AccountItem[]
}

async function recalculateAccountTotal(
  accountId: string,
  tx: typeof db,
): Promise<number> {
  const items = await tx.accountItems.where('accountId').equals(accountId).toArray()
  return sumCents(items.map((item) => item.subtotalCents))
}

async function getOpenAccount(accountId: string, tx: typeof db = db): Promise<Account> {
  const account = await tx.accounts.get(accountId)
  if (!account || account.status !== 'OPEN') {
    throw new Error('La cuenta no está disponible para editar.')
  }
  return account
}

export async function getAccountWithItems(
  accountId: string,
): Promise<AccountWithItems | undefined> {
  const account = await db.accounts.get(accountId)
  if (!account) {
    return undefined
  }

  const items = await db.accountItems
    .where('[accountId+createdAt]')
    .between([accountId, Number.MIN_SAFE_INTEGER], [accountId, Number.MAX_SAFE_INTEGER])
    .toArray()

  return { account, items }
}

export async function listAccountsByStatus(status: AccountStatus): Promise<Account[]> {
  return db.accounts
    .where('[status+createdAt]')
    .between([status, Number.MIN_SAFE_INTEGER], [status, Number.MAX_SAFE_INTEGER])
    .reverse()
    .toArray()
}

export async function listPaidAccountsBetween(
  startMs: number,
  endMs: number | null,
): Promise<Account[]> {
  const accounts = await db.accounts
    .where('[status+paidAt]')
    .between(['PAID', startMs], ['PAID', endMs ?? Number.MAX_SAFE_INTEGER])
    .reverse()
    .toArray()

  if (endMs === null) {
    return accounts
  }

  return accounts.filter((account) => (account.paidAt ?? 0) < endMs)
}

export async function deleteOpenAccount(accountId: string): Promise<void> {
  await db.transaction('rw', [db.accounts, db.accountItems], async () => {
    await getOpenAccount(accountId)
    await db.accountItems.where('accountId').equals(accountId).delete()
    await db.accounts.delete(accountId)
  })
}

export async function clearOpenAccount(accountId: string): Promise<void> {
  await deleteOpenAccount(accountId)
}

export async function reserveNextAccountNumber(): Promise<number> {
  return db.transaction('rw', db.settings, async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    if (!settings) {
      throw new Error('Configuración no encontrada.')
    }

    const number = settings.nextAccountNumber
    await db.settings.update(SETTINGS_ID, {
      nextAccountNumber: number + 1,
      updatedAt: Date.now(),
    })

    return number
  })
}

export async function createOpenAccount(): Promise<Account> {
  const now = Date.now()
  const number = await reserveNextAccountNumber()

  const account: Account = {
    id: createId(),
    number,
    tableNumber: null,
    status: 'OPEN',
    totalCents: 0,
    createdAt: now,
    updatedAt: now,
    paidAt: null,
    paymentMethod: null,
    amountReceivedCents: null,
    changeGivenCents: null,
  }

  await db.accounts.add(account)
  return account
}

export async function addProductLineToAccount(
  accountId: string,
  product: { id: string; name: string; priceCents: number },
): Promise<AccountWithItems> {
  return db.transaction('rw', [db.accounts, db.accountItems], async () => {
    const account = await db.accounts.get(accountId)
    if (!account || account.status !== 'OPEN') {
      throw new Error('La cuenta no está disponible para editar.')
    }

    const existingItems = await db.accountItems.where('accountId').equals(accountId).toArray()
    const existing = existingItems.find((item) => item.productId === product.id)

    if (existing) {
      const quantity = existing.quantity + 1
      const subtotalCents = calculateSubtotal(existing.unitPriceCents, quantity)
      await db.accountItems.update(existing.id, { quantity, subtotalCents })
    } else {
      const item: AccountItem = {
        id: createId(),
        accountId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: 1,
        subtotalCents: product.priceCents,
        createdAt: Date.now(),
      }
      await db.accountItems.add(item)
    }

    const totalCents = await recalculateAccountTotal(accountId, db)
    await db.accounts.update(accountId, { totalCents, updatedAt: Date.now() })

    const updated = await getAccountWithItems(accountId)
    if (!updated) {
      throw new Error('No se pudo recuperar la cuenta actualizada.')
    }

    return updated
  })
}

export async function createAccountWithProduct(
  product: { id: string; name: string; priceCents: number },
  tableNumber: string | null = null,
): Promise<AccountWithItems> {
  return db.transaction('rw', [db.settings, db.accounts, db.accountItems], async () => {
    const settings = await db.settings.get(SETTINGS_ID)
    if (!settings) {
      throw new Error('Configuración no encontrada.')
    }

    const now = Date.now()
    const number = settings.nextAccountNumber
    const account: Account = {
      id: createId(),
      number,
      tableNumber,
      status: 'OPEN',
      totalCents: product.priceCents,
      createdAt: now,
      updatedAt: now,
      paidAt: null,
      paymentMethod: null,
      amountReceivedCents: null,
      changeGivenCents: null,
    }

    const item: AccountItem = {
      id: createId(),
      accountId: account.id,
      productId: product.id,
      productNameSnapshot: product.name,
      unitPriceCents: product.priceCents,
      quantity: 1,
      subtotalCents: product.priceCents,
      createdAt: now,
    }

    await db.settings.update(SETTINGS_ID, {
      nextAccountNumber: number + 1,
      updatedAt: now,
    })
    await db.accounts.add(account)
    await db.accountItems.add(item)

    return { account, items: [item] }
  })
}

export async function changeAccountItemQuantity(
  accountId: string,
  itemId: string,
  delta: number,
): Promise<AccountWithItems | null> {
  return db.transaction('rw', [db.accounts, db.accountItems], async () => {
    await getOpenAccount(accountId, db)

    const item = await db.accountItems.get(itemId)
    if (!item || item.accountId !== accountId) {
      throw new Error('Línea de cuenta no encontrada.')
    }

    const nextQuantity = item.quantity + delta
    if (nextQuantity <= 0) {
      await db.accountItems.delete(itemId)
    } else {
      const subtotalCents = calculateSubtotal(item.unitPriceCents, nextQuantity)
      await db.accountItems.update(itemId, { quantity: nextQuantity, subtotalCents })
    }

    const remainingItems = await db.accountItems.where('accountId').equals(accountId).count()
    if (remainingItems === 0) {
      await db.accounts.delete(accountId)
      return null
    }

    const totalCents = await recalculateAccountTotal(accountId, db)
    await db.accounts.update(accountId, { totalCents, updatedAt: Date.now() })

    const updated = await getAccountWithItems(accountId)
    if (!updated) {
      throw new Error('No se pudo recuperar la cuenta actualizada.')
    }

    return updated
  })
}

export async function removeAccountItemLine(
  accountId: string,
  itemId: string,
): Promise<AccountWithItems | null> {
  return db.transaction('rw', [db.accounts, db.accountItems], async () => {
    await getOpenAccount(accountId, db)

    const item = await db.accountItems.get(itemId)
    if (!item || item.accountId !== accountId) {
      throw new Error('Línea de cuenta no encontrada.')
    }

    await db.accountItems.delete(itemId)

    const remainingItems = await db.accountItems.where('accountId').equals(accountId).count()
    if (remainingItems === 0) {
      await db.accounts.delete(accountId)
      return null
    }

    const totalCents = await recalculateAccountTotal(accountId, db)
    await db.accounts.update(accountId, { totalCents, updatedAt: Date.now() })

    const updated = await getAccountWithItems(accountId)
    if (!updated) {
      throw new Error('No se pudo recuperar la cuenta actualizada.')
    }

    return updated
  })
}

export async function markAccountAsPaid(
  accountId: string,
  payment: {
    paymentMethod: 'CASH' | 'CARD'
    amountReceivedCents: number
    changeGivenCents: number
  },
): Promise<AccountWithItems> {
  return db.transaction('rw', [db.accounts, db.accountItems], async () => {
    await getOpenAccount(accountId, db)

    const items = await db.accountItems.where('accountId').equals(accountId).toArray()
    if (items.length === 0) {
      throw new Error('No se puede cobrar una cuenta vacía.')
    }

    const totalCents = await recalculateAccountTotal(accountId, db)
    const now = Date.now()

    await db.accounts.update(accountId, {
      status: 'PAID',
      totalCents,
      updatedAt: now,
      paidAt: now,
      paymentMethod: payment.paymentMethod,
      amountReceivedCents: payment.amountReceivedCents,
      changeGivenCents: payment.changeGivenCents,
    })

    const updated = await getAccountWithItems(accountId)
    if (!updated || updated.account.status !== 'PAID') {
      throw new Error('No se pudo confirmar el pago.')
    }

    return updated
  })
}

export async function updateAccountTableNumber(
  accountId: string,
  tableNumber: string | null,
): Promise<void> {
  await db.transaction('rw', db.accounts, async () => {
    await getOpenAccount(accountId, db)
    await db.accounts.update(accountId, {
      tableNumber,
      updatedAt: Date.now(),
    })
  })
}
