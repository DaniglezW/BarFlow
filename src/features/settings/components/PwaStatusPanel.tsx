import { useState } from 'react'
import { Download, HardDrive, ShieldCheck, Smartphone, WifiOff } from 'lucide-react'
import { TouchButton } from '@/components/ui/TouchButton'
import { usePwaInstall } from '@/hooks/usePwaInstall'
import { usePwaUpdate } from '@/hooks/usePwaUpdate'
import { useStorageStatus } from '@/hooks/useStorageStatus'
import { getOfflineReadyLabel } from '@/utils/pwa'

export function PwaStatusPanel() {
  const isDev = import.meta.env.DEV
  const { canInstall, isInstalled, install } = usePwaInstall()
  const { offlineReady } = usePwaUpdate()
  const {
    isPersisted,
    usageLabel,
    quotaLabel,
    likelyIncognito,
    isRequesting,
    lastResult,
    requestPersistence,
  } = useStorageStatus()
  const [installError, setInstallError] = useState<string | null>(null)

  const persistenceLabel =
    isPersisted === null
      ? 'No disponible en este navegador'
      : isPersisted
        ? 'Protegido'
        : 'Sin protección extra'

  async function handleInstall() {
    setInstallError(null)
    const accepted = await install()
    if (!accepted) {
      setInstallError('La instalación se canceló o este navegador no la permite desde un botón.')
    }
  }

  return (
    <div className="space-y-4 p-4">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">Modo sin conexión</p>
        <p className="inline-flex items-center gap-2 text-base text-slate-200">
          <WifiOff className="h-4 w-4 text-emerald-400" aria-hidden />
          {getOfflineReadyLabel(offlineReady, isDev)}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          {isDev
            ? 'Estás en el servidor de desarrollo. El aviso de PWA y el service worker reales se comprueban con npm run build y npm run preview.'
            : 'Cuando el service worker termina de cachear, BarFlow sigue funcionando sin internet.'}
        </p>
      </div>

      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">Instalación</p>
        <p className="inline-flex items-center gap-2 text-base text-slate-200">
          <Smartphone className="h-4 w-4 text-brand-300" aria-hidden />
          {isInstalled ? 'Instalada como aplicación' : 'No instalada'}
        </p>
        {canInstall ? (
          <div className="mt-3">
            <TouchButton variant="secondary" fullWidth onClick={() => void handleInstall()}>
              <span className="inline-flex items-center gap-2">
                <Download className="h-4 w-4" aria-hidden />
                INSTALAR EN ESTE DISPOSITIVO
              </span>
            </TouchButton>
          </div>
        ) : null}
        {!canInstall && !isInstalled ? (
          <p className="mt-1 text-sm text-slate-400">
            En Chrome, usa el menú ⋮ → Instalar BarFlow. En desarrollo el botón suele no aparecer;
            instálala desde un build de preview en HTTPS o localhost.
          </p>
        ) : null}
        {installError ? <p className="mt-2 text-sm text-amber-200">{installError}</p> : null}
      </div>

      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">Protección de datos</p>
        <p className="inline-flex items-center gap-2 text-base text-slate-200">
          <ShieldCheck className="h-4 w-4 text-brand-300" aria-hidden />
          {persistenceLabel}
        </p>
        <p className="mt-1 text-sm text-slate-400">
          Pide al navegador que no borre las ventas y el catálogo si el dispositivo se queda sin
          espacio. Chrome no muestra un permiso: concede o deniega en silencio. Lo más fiable es
          instalar BarFlow como aplicación.
        </p>
        {isPersisted === false ? (
          <div className="mt-3">
            <TouchButton
              variant="secondary"
              fullWidth
              disabled={isRequesting}
              onClick={() => void requestPersistence()}
            >
              {isRequesting ? 'SOLICITANDO…' : 'PEDIR PROTECCIÓN AL NAVEGADOR'}
            </TouchButton>
          </div>
        ) : null}
        {lastResult === 'denied' ? (
          <p className="mt-2 rounded-xl border border-amber-900/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-200">
            Chrome ha denegado la protección extra. No es un fallo del botón: instala la app o sigue
            usando copias de seguridad. Los datos locales siguen guardándose igual.
          </p>
        ) : null}
        {lastResult === 'granted' ? (
          <p className="mt-2 text-sm text-emerald-300">
            El navegador no debería borrar BarFlow por falta de espacio.
          </p>
        ) : null}
      </div>

      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">Uso de almacenamiento</p>
        <p className="inline-flex items-center gap-2 text-base text-slate-200">
          <HardDrive className="h-4 w-4 text-slate-400" aria-hidden />
          {usageLabel} de {quotaLabel}
        </p>
      </div>

      {likelyIncognito ? (
        <p className="rounded-xl border border-amber-900/40 bg-amber-950/30 px-3 py-2 text-sm text-amber-200">
          Este navegador parece estar en modo privado. BarFlow no está pensado para incógnito: los
          datos pueden borrarse al cerrar la sesión.
        </p>
      ) : null}

      <p className="text-sm text-slate-400">
        Borrar datos del sitio, cambiar de dominio o reinstalar el navegador elimina IndexedDB.
        Mantén copias de seguridad periódicas fuera del dispositivo.
      </p>
    </div>
  )
}
