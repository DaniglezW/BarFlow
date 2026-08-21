import { useCallback, useState } from 'react'
import {
  addProductToSale,
  clearAccount,
  decreaseItemQuantity,
  increaseItemQuantity,
  removeItemFromAccount,
  type AccountWithItems,
} from '@/services/accountService'
import { getErrorMessage } from '@/types/errors'

export function useAccountEditor(initialAccountId: string | null = null) {
  const [accountId, setAccountId] = useState<string | null>(initialAccountId)
  const [flashProductId, setFlashProductId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isBusy, setIsBusy] = useState(false)

  const run = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T | undefined> => {
      if (isBusy) {
        return undefined
      }

      setIsBusy(true)
      setError(null)

      try {
        return await action()
      } catch (caughtError) {
        setError(getErrorMessage(caughtError))
        return undefined
      } finally {
        setIsBusy(false)
      }
    },
    [isBusy],
  )

  const handleMutationResult = useCallback(
    (result: AccountWithItems | null | undefined, onEmpty?: () => void) => {
      if (result === undefined) {
        return
      }

      if (result === null) {
        setAccountId(null)
        onEmpty?.()
        return
      }

      setAccountId(result.account.id)
    },
    [],
  )

  const addProduct = useCallback(
    async (productId: string, tableNumber?: string | null) => {
      const result = await run(async () => addProductToSale(accountId, productId, tableNumber))
      if (!result) {
        return
      }

      setAccountId(result.account.id)
      setFlashProductId(productId)
      window.setTimeout(() => setFlashProductId(null), 120)
    },
    [accountId, run],
  )

  const increaseQuantity = useCallback(
    async (itemId: string, onEmpty?: () => void) => {
      if (!accountId) {
        return
      }

      const result = await run(async () => increaseItemQuantity(accountId, itemId))
      handleMutationResult(result, onEmpty)
    },
    [accountId, handleMutationResult, run],
  )

  const decreaseQuantity = useCallback(
    async (itemId: string, onEmpty?: () => void) => {
      if (!accountId) {
        return
      }

      const result = await run(async () => decreaseItemQuantity(accountId, itemId))
      handleMutationResult(result, onEmpty)
    },
    [accountId, handleMutationResult, run],
  )

  const removeItem = useCallback(
    async (itemId: string, onEmpty?: () => void) => {
      if (!accountId) {
        return
      }

      const result = await run(async () => removeItemFromAccount(accountId, itemId))
      handleMutationResult(result, onEmpty)
    },
    [accountId, handleMutationResult, run],
  )

  const emptyAccount = useCallback(
    async (onEmpty?: () => void) => {
      if (!accountId) {
        return
      }

      const currentAccountId = accountId
      const ok = await run(async () => {
        await clearAccount(currentAccountId)
        return true
      })

      if (!ok) {
        return
      }

      setAccountId(null)
      onEmpty?.()
    },
    [accountId, run],
  )

  const resetSale = useCallback(() => {
    setAccountId(null)
    setError(null)
    setFlashProductId(null)
  }, [])

  const loadAccount = useCallback((nextAccountId: string | null) => {
    setAccountId(nextAccountId)
    setError(null)
  }, [])

  return {
    accountId,
    flashProductId,
    error,
    isBusy,
    addProduct,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    emptyAccount,
    resetSale,
    loadAccount,
  }
}
