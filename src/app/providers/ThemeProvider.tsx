import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ThemePreference } from '@/types/models'
import { db } from '@/db/database'
import { updateSettings } from '@/repositories/settingsRepository'
import { applyAppPalette, getPresetPalette } from '@/utils/brandPalette'

type ResolvedTheme = 'light' | 'dark'

interface ThemeContextValue {
  preference: ThemePreference
  resolvedTheme: ResolvedTheme
  setPreference: (theme: ThemePreference) => Promise<void>
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'LIGHT') {
    return 'light'
  }

  if (preference === 'DARK') {
    return 'dark'
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const settings = useLiveQuery(() => db.settings.get('app'))
  const [preference, setPreferenceState] = useState<ThemePreference>('SYSTEM')
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark')

  useEffect(() => {
    if (settings?.theme) {
      setPreferenceState(settings.theme)
    }
  }, [settings?.theme])

  useEffect(() => {
    if (preference !== 'SYSTEM') {
      setResolvedTheme(resolveTheme(preference))
      return
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => setResolvedTheme(resolveTheme('SYSTEM'))
    mediaQuery.addEventListener('change', handleChange)
    setResolvedTheme(resolveTheme('SYSTEM'))

    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [preference])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    applyAppPalette(settings, resolvedTheme)
  }, [settings, resolvedTheme])

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      setPreference: async (theme) => {
        setPreferenceState(theme)
        const preset = getPresetPalette(resolveTheme(theme))
        await updateSettings({
          theme,
          colorBg: preset.colorBg,
          colorSurface: preset.colorSurface,
          colorText: preset.colorText,
        })
      },
    }),
    [preference, resolvedTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useThemePreference(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useThemePreference debe usarse dentro de ThemeProvider')
  }
  return context
}
