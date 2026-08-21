export function formatStorageBytes(bytes: number | undefined): string {
  if (bytes === undefined || Number.isNaN(bytes)) {
    return '—'
  }

  if (bytes < 1024) {
    return `${bytes} B`
  }

  const units = ['KB', 'MB', 'GB'] as const
  let value = bytes
  let unitIndex = -1

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }

  const formatted = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)
  return `${formatted} ${units[unitIndex]}`
}

export function isQuotaExceededError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError' || error.code === 22
  }

  return error instanceof Error && error.name === 'QuotaExceededError'
}

export async function estimateStorageUsage(): Promise<{
  usageBytes?: number
  quotaBytes?: number
  usageLabel: string
  quotaLabel: string
}> {
  if (!navigator.storage?.estimate) {
    return {
      usageLabel: '—',
      quotaLabel: '—',
    }
  }

  const { usage, quota } = await navigator.storage.estimate()

  return {
    usageBytes: usage,
    quotaBytes: quota,
    usageLabel: formatStorageBytes(usage),
    quotaLabel: formatStorageBytes(quota),
  }
}

export async function isStoragePersisted(): Promise<boolean | null> {
  if (!navigator.storage?.persisted) {
    return null
  }

  return navigator.storage.persisted()
}

export async function requestStoragePersistence(): Promise<boolean> {
  if (!navigator.storage?.persist) {
    return false
  }

  return navigator.storage.persist()
}

export async function detectLikelyIncognito(): Promise<boolean> {
  if (!navigator.storage?.estimate) {
    return false
  }

  try {
    const { quota } = await navigator.storage.estimate()
    return quota !== undefined && quota < 120 * 1024 * 1024
  } catch {
    return false
  }
}
