import { DEFAULT_APP_PALETTE, LIGHT_APP_PALETTE, type AppPalette } from '@/types/models'

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value)
}

export function normalizeHexColor(value: string): string {
  return value.trim().toLowerCase()
}

function parseRgb(hex: string): { r: number; g: number; b: number } {
  const value = hex.slice(1)
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  }
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, channel)).toString(16).padStart(2, '0'))
    .join('')}`
}

export function mixHex(from: string, to: string, amount: number): string {
  const start = parseRgb(from)
  const end = parseRgb(to)
  return toHex(
    Math.round(start.r + (end.r - start.r) * amount),
    Math.round(start.g + (end.g - start.g) * amount),
    Math.round(start.b + (end.b - start.b) * amount),
  )
}

export function darkenHex(hex: string, factor = 0.18): string {
  return mixHex(hex, '#000000', factor)
}

export function lightenHex(hex: string, factor = 0.18): string {
  return mixHex(hex, '#ffffff', factor)
}

export type { AppPalette }

export function getPresetPalette(theme: 'light' | 'dark'): AppPalette {
  return theme === 'light' ? { ...LIGHT_APP_PALETTE } : { ...DEFAULT_APP_PALETTE }
}

function readColor(
  value: unknown,
  fallback: string,
): string {
  return isHexColor(value) ? normalizeHexColor(value) : fallback
}

export function resolveAppPalette(
  palette?: Partial<AppPalette> & {
    brandPrimary?: string
    brandSecondary?: string
    brandTertiary?: string
  } | null,
  theme: 'light' | 'dark' = 'dark',
): AppPalette {
  const preset = getPresetPalette(theme)
  const accentFallback = readColor(palette?.brandPrimary, preset.colorAccent)

  return {
    colorBg: readColor(palette?.colorBg, preset.colorBg),
    colorSurface: readColor(palette?.colorSurface, preset.colorSurface),
    colorText: readColor(palette?.colorText, preset.colorText),
    colorAccent: readColor(palette?.colorAccent, accentFallback),
  }
}

export function applyAppPalette(
  palette?: Parameters<typeof resolveAppPalette>[0],
  theme: 'light' | 'dark' = 'dark',
): void {
  const resolved = resolveAppPalette(palette, theme)
  const root = document.documentElement.style
  const muted = mixHex(resolved.colorText, resolved.colorBg, 0.42)
  const border = mixHex(resolved.colorSurface, resolved.colorText, 0.14)

  root.setProperty('--color-slate-950', resolved.colorBg)
  root.setProperty('--color-slate-900', resolved.colorSurface)
  root.setProperty('--color-slate-800', border)
  root.setProperty('--color-slate-700', mixHex(resolved.colorSurface, resolved.colorText, 0.24))
  root.setProperty('--color-slate-600', mixHex(resolved.colorSurface, resolved.colorText, 0.36))
  root.setProperty('--color-slate-500', muted)
  root.setProperty('--color-slate-400', mixHex(resolved.colorText, resolved.colorBg, 0.32))
  root.setProperty('--color-slate-300', mixHex(resolved.colorText, resolved.colorBg, 0.2))
  root.setProperty('--color-slate-200', mixHex(resolved.colorText, resolved.colorBg, 0.1))
  root.setProperty('--color-slate-100', mixHex(resolved.colorText, resolved.colorBg, 0.05))
  root.setProperty('--color-slate-50', resolved.colorText)

  root.setProperty('--color-brand-500', resolved.colorAccent)
  root.setProperty('--color-brand-400', lightenHex(resolved.colorAccent, 0.18))
  root.setProperty('--color-brand-300', lightenHex(resolved.colorAccent, 0.32))
  root.setProperty('--color-brand-600', darkenHex(resolved.colorAccent, 0.18))
}
