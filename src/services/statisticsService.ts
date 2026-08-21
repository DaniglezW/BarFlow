import { getAccountItemsForAccounts } from '@/repositories/accountItemRepository'
import {
  listAccountsByStatus,
  listPaidAccountsBetween,
} from '@/repositories/accountRepository'
import type { Account, AccountItem } from '@/types/models'
import type { DailyStats, PeriodSummary, ProductSalesStat, SalePeriod } from '@/types/domain'
import { getPaidAccountsRange } from '@/utils/dates'
import { sumCents } from '@/utils/money'

interface PaidSalesBundle {
  accounts: Account[]
  items: AccountItem[]
}

async function loadPaidSalesForPeriod(period: SalePeriod): Promise<PaidSalesBundle> {
  const { startMs, endMs } = getPaidAccountsRange(period)
  const accounts = await listPaidAccountsBetween(startMs, endMs)
  const items = await getAccountItemsForAccounts(accounts.map((account) => account.id))
  return { accounts, items }
}

function sumUnits(items: readonly AccountItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0)
}

function buildProductSalesStats(items: readonly AccountItem[]): ProductSalesStat[] {
  const grouped = new Map<
    string,
    { productName: string; quantitySold: number; revenueCents: number }
  >()

  for (const item of items) {
    const current = grouped.get(item.productId)
    if (current) {
      current.quantitySold += item.quantity
      current.revenueCents += item.subtotalCents
      current.productName = item.productNameSnapshot
    } else {
      grouped.set(item.productId, {
        productName: item.productNameSnapshot,
        quantitySold: item.quantity,
        revenueCents: item.subtotalCents,
      })
    }
  }

  return [...grouped.entries()]
    .map(([productId, stats]) => ({
      productId,
      productName: stats.productName,
      quantitySold: stats.quantitySold,
      revenueCents: stats.revenueCents,
    }))
    .sort((a, b) => {
      if (b.quantitySold !== a.quantitySold) {
        return b.quantitySold - a.quantitySold
      }
      return b.revenueCents - a.revenueCents
    })
}

function averageTicket(totalSoldCents: number, paidAccountsCount: number): number {
  if (paidAccountsCount === 0) {
    return 0
  }

  return Math.round(totalSoldCents / paidAccountsCount)
}

export async function getOpenAccountsCount(): Promise<number> {
  const accounts = await listAccountsByStatus('OPEN')
  return accounts.filter((account) => account.totalCents > 0).length
}

export async function getDailyStats(): Promise<DailyStats> {
  const { accounts, items } = await loadPaidSalesForPeriod('today')
  const totalSoldCents = sumCents(accounts.map((account) => account.totalCents))
  const paidAccountsCount = accounts.length
  const openAccountsCount = await getOpenAccountsCount()

  return {
    totalSoldCents,
    paidAccountsCount,
    openAccountsCount,
    totalUnitsSold: sumUnits(items),
    averageTicketCents: averageTicket(totalSoldCents, paidAccountsCount),
  }
}

export async function getPeriodSummary(period: SalePeriod): Promise<PeriodSummary> {
  const { accounts, items } = await loadPaidSalesForPeriod(period)

  return {
    period,
    totalSoldCents: sumCents(accounts.map((account) => account.totalCents)),
    paidAccountsCount: accounts.length,
    totalUnitsSold: sumUnits(items),
  }
}

export async function getProductSalesStats(period: SalePeriod): Promise<ProductSalesStat[]> {
  const { items } = await loadPaidSalesForPeriod(period)
  return buildProductSalesStats(items)
}

export type HistoricPeriod = 'today' | 'week' | 'month'

export async function getHistoricSummary(period: HistoricPeriod): Promise<PeriodSummary> {
  return getPeriodSummary(period)
}
