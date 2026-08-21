import { useCallback, useEffect, useState } from 'react'
import {
  detectLikelyIncognito,
  estimateStorageUsage,
  isStoragePersisted,
  requestStoragePersistence,
} from '@/utils/storage'

export function useStorageStatus() {
  const [isPersisted, setIsPersisted] = useState<boolean | null>(null)
  const [usageLabel, setUsageLabel] = useState('—')
  const [quotaLabel, setQuotaLabel] = useState('—')
  const [likelyIncognito, setLikelyIncognito] = useState(false)
  const [isRequesting, setIsRequesting] = useState(false)

  const [lastResult, setLastResult] = useState<'granted' | 'denied' | null>(null)

  const refresh = useCallback(async () => {
    const [persisted, estimate, incognito] = await Promise.all([
      isStoragePersisted(),
      estimateStorageUsage(),
      detectLikelyIncognito(),
    ])

    setIsPersisted(persisted)
    setUsageLabel(estimate.usageLabel)
    setQuotaLabel(estimate.quotaLabel)
    setLikelyIncognito(incognito)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const requestPersistence = useCallback(async (): Promise<boolean> => {
    setIsRequesting(true)
    try {
      const granted = await requestStoragePersistence()
      setIsPersisted(granted)
      setLastResult(granted ? 'granted' : 'denied')
      await refresh()
      return granted
    } finally {
      setIsRequesting(false)
    }
  }, [refresh])

  return {
    isPersisted,
    usageLabel,
    quotaLabel,
    likelyIncognito,
    lastResult,
    isRequesting,
    requestPersistence,
    refresh,
  }
}
