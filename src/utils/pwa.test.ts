import { describe, expect, it } from 'vitest'
import { getOfflineReadyLabel } from '@/utils/pwa'

describe('pwa utils', () => {
  it('returns ready label when offline cache is prepared', () => {
    expect(getOfflineReadyLabel(true)).toBe('Disponible sin conexión')
  })

  it('returns preparing label while service worker is warming up', () => {
    expect(getOfflineReadyLabel(false)).toBe('Preparando modo sin conexión…')
  })

  it('returns development label in local server', () => {
    expect(getOfflineReadyLabel(false, true)).toBe('Modo desarrollo')
  })
})
