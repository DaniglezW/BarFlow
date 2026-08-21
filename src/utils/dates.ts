import { format, isToday, isYesterday, startOfDay, startOfMonth, startOfWeek, subDays } from 'date-fns'
import { es } from 'date-fns/locale'

export function formatTime(timestamp: number): string {
  return format(timestamp, 'HH:mm', { locale: es })
}

export function formatDateTime(timestamp: number): string {
  return format(timestamp, 'dd/MM/yyyy HH:mm', { locale: es })
}

export function formatDate(timestamp: number): string {
  return format(timestamp, 'dd/MM/yyyy', { locale: es })
}

export function getRelativeDayLabel(timestamp: number): string {
  const date = new Date(timestamp)

  if (isToday(date)) {
    return 'Hoy'
  }

  if (isYesterday(date)) {
    return 'Ayer'
  }

  return formatDate(timestamp)
}

export function startOfTodayMs(): number {
  return startOfDay(new Date()).getTime()
}

export function startOfYesterdayMs(): number {
  return startOfDay(subDays(new Date(), 1)).getTime()
}

export function startOfWeekMs(): number {
  return startOfWeek(new Date(), { locale: es, weekStartsOn: 1 }).getTime()
}

export function startOfMonthMs(): number {
  return startOfMonth(new Date()).getTime()
}

export function getPaidAccountsRange(
  period: 'today' | 'yesterday' | 'week' | 'month',
): { startMs: number; endMs: number | null } {
  const todayStart = startOfTodayMs()

  switch (period) {
    case 'today':
      return { startMs: todayStart, endMs: null }
    case 'yesterday':
      return { startMs: startOfYesterdayMs(), endMs: todayStart }
    case 'week':
      return { startMs: startOfWeekMs(), endMs: null }
    case 'month':
      return { startMs: startOfMonthMs(), endMs: null }
  }
}

export function timestampFilename(prefix: string, extension: string): string {
  const stamp = format(new Date(), 'yyyy-MM-dd-HH-mm')
  return `${prefix}-${stamp}.${extension}`
}
