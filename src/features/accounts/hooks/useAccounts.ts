import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/database'
import type { Account } from '@/types/models'
import type { PaidAccountsFilter } from '@/features/accounts/types'
import { formatAccountItemsPreview } from '@/features/accounts/types'
import { getPaidAccountsRange } from '@/utils/dates'
import { getAccountItemsForAccounts } from '@/repositories/accountItemRepository'

export interface AccountListEntry extends Account {
  itemsPreview: string
}

async function withItemsPreview(accounts: Account[]): Promise<AccountListEntry[]> {
  const items = await getAccountItemsForAccounts(accounts.map((account) => account.id))
  const itemsByAccount = new Map<string, typeof items>()

  for (const item of items) {
    const list = itemsByAccount.get(item.accountId) ?? []
    list.push(item)
    itemsByAccount.set(item.accountId, list)
  }

  return accounts.map((account) => ({
    ...account,
    itemsPreview: formatAccountItemsPreview(itemsByAccount.get(account.id) ?? []),
  }))
}

export function useOpenAccounts() {
  return useLiveQuery(async () => {
    const accounts = await db.accounts
      .where('[status+createdAt]')
      .between(['OPEN', Number.MIN_SAFE_INTEGER], ['OPEN', Number.MAX_SAFE_INTEGER])
      .reverse()
      .toArray()

    return withItemsPreview(accounts.filter((account) => account.totalCents > 0))
  }, [])
}

export function usePaidAccounts(filter: PaidAccountsFilter) {
  return useLiveQuery(async () => {
    const { startMs, endMs } = getPaidAccountsRange(filter)
    const accounts = await db.accounts
      .where('[status+paidAt]')
      .between(['PAID', startMs], ['PAID', endMs ?? Number.MAX_SAFE_INTEGER])
      .reverse()
      .toArray()

    if (endMs === null) {
      return withItemsPreview(accounts)
    }

    return withItemsPreview(accounts.filter((account) => (account.paidAt ?? 0) < endMs))
  }, [filter])
}
