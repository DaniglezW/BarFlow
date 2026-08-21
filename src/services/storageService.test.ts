import { describe, expect, it } from 'vitest'
import { DomainError } from '@/types/errors'
import { assertNotStorageError } from '@/services/storageService'

describe('storageService', () => {
  it('maps quota errors to domain storage errors', () => {
    expect(() =>
      assertNotStorageError(new DOMException('Quota exceeded', 'QuotaExceededError')),
    ).toThrowError(DomainError)
  })
})
