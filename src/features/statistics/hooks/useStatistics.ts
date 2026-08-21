import { useLiveQuery } from 'dexie-react-hooks'
import {
  getDailyStats,
  getHistoricSummary,
  getProductSalesStats,
  type HistoricPeriod,
} from '@/services/statisticsService'
import type { SalePeriod } from '@/types/domain'

export function useDailyStats() {
  return useLiveQuery(() => getDailyStats(), [])
}

export function useProductSalesStats(period: SalePeriod = 'today') {
  return useLiveQuery(() => getProductSalesStats(period), [period])
}

export function useHistoricSummary(period: HistoricPeriod) {
  return useLiveQuery(() => getHistoricSummary(period), [period])
}
