import { describe, expect, it } from 'vitest'
import { DEFAULT_APP_PALETTE } from '@/types/models'
import { darkenHex, isHexColor, mixHex, resolveAppPalette } from '@/utils/brandPalette'

describe('brandPalette', () => {
  it('accepts six-digit hex colors', () => {
    expect(isHexColor('#0ea5e9')).toBe(true)
    expect(isHexColor('#FFF')).toBe(false)
    expect(isHexColor('blue')).toBe(false)
  })

  it('falls back to the default palette', () => {
    expect(resolveAppPalette({}, 'dark')).toEqual(DEFAULT_APP_PALETTE)
    expect(resolveAppPalette({ colorAccent: '#ff0000' }).colorAccent).toBe('#ff0000')
  })

  it('maps a previous accent color from brandPrimary', () => {
    expect(resolveAppPalette({ brandPrimary: '#aabbcc' }).colorAccent).toBe('#aabbcc')
  })

  it('darkens and mixes hex colors', () => {
    expect(darkenHex('#ffffff', 0.2)).toBe('#cccccc')
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
  })
})
