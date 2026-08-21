import { db } from '@/db/database'
import type { AccountItem } from '@/types/models'

export async function getAccountItemsForAccounts(
  accountIds: readonly string[],
): Promise<AccountItem[]> {
  if (accountIds.length === 0) {
    return []
  }

  const results = await Promise.all(
    accountIds.map((accountId) =>
      db.accountItems.where('accountId').equals(accountId).toArray(),
    ),
  )

  return results.flat()
}
