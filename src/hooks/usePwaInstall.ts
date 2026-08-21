import { useCallback, useEffect, useRef, useState } from 'react'
import { isStandaloneDisplayMode } from '@/utils/pwa'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function usePwaInstall() {
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null)
  const [canInstall, setCanInstall] = useState(false)
  const [isInstalled, setIsInstalled] = useState(isStandaloneDisplayMode)

  useEffect(() => {
    setIsInstalled(isStandaloneDisplayMode())

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      deferredPromptRef.current = event as BeforeInstallPromptEvent
      setCanInstall(true)
    }

    const handleAppInstalled = () => {
      deferredPromptRef.current = null
      setCanInstall(false)
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const install = useCallback(async (): Promise<boolean> => {
    const promptEvent = deferredPromptRef.current
    if (!promptEvent) {
      return false
    }

    await promptEvent.prompt()
    const { outcome } = await promptEvent.userChoice
    deferredPromptRef.current = null
    setCanInstall(false)

    if (outcome === 'accepted') {
      setIsInstalled(true)
      return true
    }

    return false
  }, [])

  return {
    canInstall,
    isInstalled,
    install,
  }
}
