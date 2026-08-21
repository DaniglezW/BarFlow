export function isStandaloneDisplayMode(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean }

  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    navigatorWithStandalone.standalone === true
  )
}

export function getOfflineReadyLabel(offlineReady: boolean, isDev = false): string {
  if (isDev) {
    return 'Modo desarrollo'
  }

  return offlineReady ? 'Disponible sin conexión' : 'Preparando modo sin conexión…'
}
