import { NavLink, Outlet } from 'react-router-dom'
import {
  BarChart3,
  ClipboardList,
  Package,
  Settings,
  ShoppingCart,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCriticalOperation } from '@/app/providers/CriticalOperationProvider'
import { db } from '@/db/database'
import { useConnectionStatus } from '@/hooks/useConnectionStatus'
import { usePwaUpdate } from '@/hooks/usePwaUpdate'
import { TouchButton } from '@/components/ui/TouchButton'
import { getOfflineReadyLabel } from '@/utils/pwa'

const navItems = [
  { to: '/venta', label: 'Venta', icon: ShoppingCart },
  { to: '/cuentas', label: 'Cuentas', icon: ClipboardList },
  { to: '/catalogo', label: 'Catálogo', icon: Package },
  { to: '/estadisticas', label: 'Estadísticas', icon: BarChart3 },
  { to: '/configuracion', label: 'Ajustes', icon: Settings },
] as const

function navClassName(isActive: boolean): string {
  return [
    'flex h-full w-full min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1.5 text-[10px] font-semibold leading-tight transition-colors sm:text-xs',
    isActive
      ? 'bg-brand-500 text-white'
      : 'text-slate-300 hover:bg-slate-800 active:bg-slate-700',
  ].join(' ')
}

export function AppShell() {
  const settings = useLiveQuery(() => db.settings.get('app'))
  const { isOnline, statusLabel } = useConnectionStatus()
  const { needRefresh, offlineReady, applyUpdate, dismissUpdate } = usePwaUpdate()
  const { isCritical } = useCriticalOperation()

  return (
    <div className="flex h-full w-full min-w-0 flex-col overflow-hidden bg-slate-950 text-slate-100">
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-4 py-3 min-w-0">
        <div className="min-w-0 shrink">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">BarFlow TPV</p>
          <h1 className="truncate text-lg font-bold text-slate-50">
            {settings?.barName ?? 'Mi Bar'}
          </h1>
        </div>

        <div className="flex min-w-0 shrink-0 items-center">
          <div
            className="hidden max-w-[12rem] min-w-0 items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-xs text-slate-300 sm:inline-flex md:max-w-none"
            title={`${statusLabel} · ${getOfflineReadyLabel(offlineReady, import.meta.env.DEV)}`}
          >
            {isOnline ? (
              <Wifi className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0 text-amber-400" aria-hidden />
            )}
            <span className="truncate">{statusLabel}</span>
            <span className={`hidden shrink-0 md:inline ${offlineReady ? 'text-emerald-400' : 'text-amber-300'}`}>
              · {getOfflineReadyLabel(offlineReady, import.meta.env.DEV)}
            </span>
          </div>
        </div>
      </header>

      {!offlineReady && !import.meta.env.DEV ? (
        <div className="shrink-0 border-b border-slate-800 bg-slate-900/80 px-4 py-2 text-sm text-slate-300">
          {getOfflineReadyLabel(false)} Los datos locales ya funcionan; el app shell terminará de
          cachearse en breve.
        </div>
      ) : null}

      {needRefresh ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-amber-900/40 bg-amber-950/40 px-4 py-3 text-sm">
          <p>
            {isCritical
              ? 'Hay una nueva versión disponible. Podrás actualizar cuando termines el cobro o guardado en curso.'
              : 'Hay una nueva versión disponible.'}
          </p>
          <div className="flex gap-2">
            <TouchButton size="md" variant="ghost" onClick={dismissUpdate}>
              Más tarde
            </TouchButton>
            <TouchButton
              size="md"
              variant="primary"
              disabled={isCritical}
              onClick={() => void applyUpdate()}
            >
              Actualizar
            </TouchButton>
          </div>
        </div>
      ) : null}

      <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <Outlet />
      </main>

      <nav className="min-w-0 shrink-0 border-t border-slate-800 bg-slate-950/95 px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] sm:px-2">
        <ul className="grid w-full min-w-0 grid-cols-5 gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to} className="min-w-0">
              <NavLink to={to} className={({ isActive }) => navClassName(isActive)}>
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                <span className="w-full text-center break-words">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
