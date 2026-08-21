import { describe, expect, it } from 'vitest'
import { formatStorageBytes, isQuotaExceededError } from '@/utils/storage'

describe('storage utils', () => {
  it('formats bytes for human display', () => {
    expect(formatStorageBytes(512)).toBe('512 B')
    expect(formatStorageBytes(2048)).toBe('2 KB')
    expect(formatStorageBytes(5 * 1024 * 1024)).toBe('5 MB')
  })

  it('detects quota exceeded errors', () => {
    const error = new DOMException('Quota exceeded', 'QuotaExceededError')
    expect(isQuotaExceededError(error)).toBe(true)
  })
})
