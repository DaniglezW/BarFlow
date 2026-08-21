import { useState } from 'react'
import { Panel } from '@/components/layout/Panel'
import { LoadingState } from '@/components/feedback/LoadingState'
import { ProductRankingList } from '@/features/statistics/components/ProductRankingList'
import { StatCard, StatCardMoney } from '@/features/statistics/components/StatCard'
import {
  useDailyStats,
  useHistoricSummary,
  useProductSalesStats,
} from '@/features/statistics/hooks/useStatistics'
import type { HistoricPeriod } from '@/services/statisticsService'
import type { SalePeriod } from '@/types/domain'

const productPeriods: Array<{ id: SalePeriod; label: string }> = [
  { id: 'today', label: 'Hoy' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
]

const historicPeriods: Array<{ id: HistoricPeriod; label: string }> = [
  { id: 'today', label: 'Día' },
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
]

export function StatisticsPage() {
  const [productPeriod, setProductPeriod] = useState<SalePeriod>('today')
  const [historicPeriod, setHistoricPeriod] = useState<HistoricPeriod>('week')

  const dailyStats = useDailyStats()
  const productStats = useProductSalesStats(productPeriod)
  const historicSummary = useHistoricSummary(historicPeriod)

  const isLoading =
    dailyStats === undefined || productStats === undefined || historicSummary === undefined

  if (isLoading) {
    return (
      <div className="h-full p-3">
        <LoadingState label="Calculando estadísticas…" />
      </div>
    )
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto p-3">
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <Panel title="Hoy">
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCardMoney label="Total vendido" cents={dailyStats.totalSoldCents} />
            <StatCard
              label="Cuentas pagadas"
              value={String(dailyStats.paidAccountsCount)}
            />
            <StatCard
              label="Cuentas pendientes"
              value={String(dailyStats.openAccountsCount)}
            />
            <StatCard
              label="Productos vendidos"
              value={String(dailyStats.totalUnitsSold)}
              hint="Unidades en ventas pagadas hoy"
            />
            <StatCardMoney
              label="Ticket medio"
              cents={dailyStats.averageTicketCents}
              hint="Media de cuentas pagadas hoy"
            />
          </div>
        </Panel>

        <Panel title="Productos">
          <div className="border-b border-slate-800 px-3 py-3">
            <div className="grid grid-cols-3 gap-2">
              {productPeriods.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setProductPeriod(period.id)}
                  className={[
                    'min-h-11 rounded-xl px-3 text-sm font-semibold transition-colors',
                    productPeriod === period.id
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700',
                  ].join(' ')}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
          <ProductRankingList products={productStats} />
        </Panel>

        <Panel title="Histórico">
          <div className="border-b border-slate-800 px-3 py-3">
            <div className="grid grid-cols-3 gap-2">
              {historicPeriods.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setHistoricPeriod(period.id)}
                  className={[
                    'min-h-11 rounded-xl px-3 text-sm font-semibold transition-colors',
                    historicPeriod === period.id
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700',
                  ].join(' ')}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 p-4 sm:grid-cols-3">
            <StatCardMoney label="Total vendido" cents={historicSummary.totalSoldCents} />
            <StatCard
              label="Cuentas pagadas"
              value={String(historicSummary.paidAccountsCount)}
            />
            <StatCard
              label="Unidades vendidas"
              value={String(historicSummary.totalUnitsSold)}
            />
          </div>
        </Panel>
      </div>
    </div>
  )
}
