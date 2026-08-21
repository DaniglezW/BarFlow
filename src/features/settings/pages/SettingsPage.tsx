import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Database, RotateCcw, Settings2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useThemePreference } from '@/app/providers/ThemeProvider'
import { Panel } from '@/components/layout/Panel'
import { FormField } from '@/components/ui/FormField'
import { TextInput } from '@/components/ui/TextInput'
import { TouchButton } from '@/components/ui/TouchButton'
import { ColorSwatch } from '@/features/settings/components/ColorSwatch'
import { PwaStatusPanel } from '@/features/settings/components/PwaStatusPanel'
import { db } from '@/db/database'
import { updateSettings } from '@/repositories/settingsRepository'
import type { AppPalette, ThemePreference } from '@/types/models'
import { formatDateTime } from '@/utils/dates'
import {
  getPresetPalette,
  isHexColor,
  normalizeHexColor,
  resolveAppPalette,
} from '@/utils/brandPalette'

const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: 'SYSTEM', label: 'Sistema' },
  { value: 'LIGHT', label: 'Claro' },
  { value: 'DARK', label: 'Oscuro' },
]

export function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get('app'))
  const { preference, resolvedTheme, setPreference } = useThemePreference()
  const [barName, setBarName] = useState('')
  const [nameError, setNameError] = useState<string | undefined>()
  const [nameSaved, setNameSaved] = useState(false)
  const [palette, setPalette] = useState<AppPalette>(() => getPresetPalette('dark'))

  useEffect(() => {
    if (settings?.barName) {
      setBarName(settings.barName)
    }
  }, [settings?.barName])

  useEffect(() => {
    if (settings) {
      setPalette(resolveAppPalette(settings, resolvedTheme))
    }
  }, [
    settings?.colorBg,
    settings?.colorSurface,
    settings?.colorText,
    settings?.colorAccent,
    resolvedTheme,
  ])

  async function handleSaveBarName() {
    const trimmed = barName.trim()
    if (!trimmed) {
      setNameError('El nombre del bar no puede estar vacío.')
      return
    }

    setNameError(undefined)
    await updateSettings({ barName: trimmed })
    setNameSaved(true)
    window.setTimeout(() => setNameSaved(false), 2000)
  }

  async function handlePaletteChange(key: keyof AppPalette, value: string) {
    const nextValue = value.startsWith('#') ? value : `#${value}`
    setPalette((current) => ({ ...current, [key]: nextValue }))
    if (!isHexColor(nextValue)) {
      return
    }
    await updateSettings({ [key]: normalizeHexColor(nextValue) })
  }

  async function handleResetPalette() {
    const preset = getPresetPalette(resolvedTheme)
    setPalette(preset)
    await updateSettings(preset)
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto p-3">
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <Panel title="Configuración general">
          <div className="space-y-5 p-4">
            <FormField label="Nombre del bar" error={nameError}>
              <div className="flex flex-col gap-3 sm:flex-row">
                <TextInput
                  value={barName}
                  onChange={(event) => {
                    setBarName(event.target.value)
                    setNameSaved(false)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void handleSaveBarName()
                    }
                  }}
                  placeholder="Mi Bar"
                  invalid={Boolean(nameError)}
                  aria-label="Nombre del bar"
                />
                <TouchButton size="md" variant="primary" onClick={() => void handleSaveBarName()}>
                  Guardar
                </TouchButton>
              </div>
              {nameSaved ? (
                <span className="block text-sm text-emerald-400">Nombre actualizado.</span>
              ) : null}
            </FormField>

            <FormField
              label="Apariencia"
              hint="Claro y oscuro cambian fondo, paneles y texto. Después puedes afinar cada color."
            >
              <div className="grid grid-cols-3 gap-2">
                {themeOptions.map((option) => (
                  <TouchButton
                    key={option.value}
                    size="md"
                    variant={preference === option.value ? 'primary' : 'secondary'}
                    onClick={() => void setPreference(option.value)}
                    aria-pressed={preference === option.value}
                  >
                    {option.label}
                  </TouchButton>
                ))}
              </div>
            </FormField>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Colores de la app
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Fondo de pantalla, paneles, letras y botones.
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <ColorSwatch
                  label="Fondo"
                  value={palette.colorBg}
                  onChange={(value) => void handlePaletteChange('colorBg', value)}
                />
                <ColorSwatch
                  label="Paneles"
                  value={palette.colorSurface}
                  onChange={(value) => void handlePaletteChange('colorSurface', value)}
                />
                <ColorSwatch
                  label="Texto"
                  value={palette.colorText}
                  onChange={(value) => void handlePaletteChange('colorText', value)}
                />
                <ColorSwatch
                  label="Botones"
                  value={palette.colorAccent}
                  onChange={(value) => void handlePaletteChange('colorAccent', value)}
                />
              </div>
              <button
                type="button"
                onClick={() => void handleResetPalette()}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 text-sm font-semibold text-slate-200 transition-colors hover:border-brand-400 hover:bg-slate-800 hover:text-white"
              >
                <RotateCcw className="h-4 w-4 text-brand-300" aria-hidden />
                Restaurar paleta
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Moneda</p>
                <p className="text-base text-slate-200">{settings?.currencyCode ?? 'EUR'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">
                  Última copia de seguridad
                </p>
                <p className="text-base text-slate-200">
                  {settings?.lastBackupAt
                    ? formatDateTime(settings.lastBackupAt)
                    : 'Sin copias registradas'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Versión</p>
              <p className="text-base text-slate-200">0.1.0</p>
            </div>
          </div>
        </Panel>

        <Panel title="Aplicación e instalación">
          <PwaStatusPanel />
        </Panel>

        <Panel title="Administración">
          <Link
            to="/configuracion/copias"
            className="flex min-h-16 items-center gap-4 px-4 py-3 transition-colors hover:bg-slate-900"
          >
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800 text-brand-300">
              <Database className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-slate-100">Copias de seguridad</span>
              <span className="block text-sm text-slate-400">
                Exportar, importar y exportar ventas
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" aria-hidden />
          </Link>
        </Panel>

        <div className="flex items-center gap-2 px-1 text-sm text-slate-500">
          <Settings2 className="h-4 w-4" aria-hidden />
          <span>BarFlow funciona completamente en local. Internet no es necesario.</span>
        </div>
      </div>
    </div>
  )
}
