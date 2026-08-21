import { DomainError } from '@/types/errors'
import { isQuotaExceededError } from '@/utils/storage'

export function assertNotStorageError(error: unknown): never {
  if (isQuotaExceededError(error)) {
    throw new DomainError(
      'STORAGE',
      'Espacio de almacenamiento agotado. Exporta una copia de seguridad y libera espacio en el dispositivo.',
    )
  }

  if (error instanceof Error) {
    throw error
  }

  throw new Error('Ha ocurrido un error inesperado.')
}

export async function runWithStorageHandling<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation()
  } catch (error) {
    assertNotStorageError(error)
    throw error
  }
}
