import { formatMoney } from '@/utils/money'

interface StatCardProps {
  label: string
  value: string
  hint?: string
}

export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-50">{value}</p>
      {hint ? <p className="mt-1 text-sm text-slate-400">{hint}</p> : null}
    </div>
  )
}

interface StatCardMoneyProps {
  label: string
  cents: number
  hint?: string
}

export function StatCardMoney({ label, cents, hint }: StatCardMoneyProps) {
  return <StatCard label={label} value={formatMoney(cents)} hint={hint} />
}
