import type { PaymentMethod } from './models'

export interface PaymentDraft {
  method: PaymentMethod
  amountReceivedCents: number
}

export interface CashInputState {
  displayValue: string
  cents: number
}

export type SalePeriod = 'today' | 'yesterday' | 'week' | 'month'

export interface ProductSalesStat {
  productId: string
  productName: string
  quantitySold: number
  revenueCents: number
}

export interface DailyStats {
  totalSoldCents: number
  paidAccountsCount: number
  openAccountsCount: number
  totalUnitsSold: number
  averageTicketCents: number
}

export interface PeriodSummary {
  period: SalePeriod
  totalSoldCents: number
  paidAccountsCount: number
  totalUnitsSold: number
}
