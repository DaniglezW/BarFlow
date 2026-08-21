import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export function usePwaUpdate() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(registration) {
      if (registration) {
        console.info('[BarFlow] Service worker registrado')
      }
    },
    onRegisterError(error) {
      console.error('[BarFlow] Error registrando service worker', error)
    },
  })

  const [offlineReady, setOfflineReady] = useState(import.meta.env.DEV)

  useEffect(() => {
    if (import.meta.env.DEV || !('serviceWorker' in navigator)) {
      return
    }

    navigator.serviceWorker.ready.then(() => {
      setOfflineReady(true)
    })
  }, [])

  return {
    needRefresh,
    offlineReady,
    applyUpdate: () => updateServiceWorker(true),
    dismissUpdate: () => setNeedRefresh(false),
  }
}
