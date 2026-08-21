import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Panel } from '@/components/layout/Panel'
import { LoadingState } from '@/components/feedback/LoadingState'
import { PaymentModal } from '@/features/payments/components/PaymentModal'
import { CategorySelector } from '@/features/sale/components/CategorySelector'
import { ProductGrid } from '@/features/sale/components/ProductGrid'
import { SaleAccountPanel } from '@/features/sale/components/SaleAccountPanel'
import { useAccountEditor } from '@/features/sale/hooks/useAccountEditor'
import { useActiveCategories, useActiveProducts, useAccountWithItems } from '@/hooks/useCatalog'
import { useIsLandscape } from '@/hooks/useOrientation'
import { useCriticalOperationScope } from '@/app/providers/CriticalOperationProvider'
import { setAccountTableNumber } from '@/services/accountService'

interface AccountEditorLayoutProps {
  initialAccountId?: string | null
  onAccountEmptied?: () => void
  onPaymentComplete?: () => void
  onAccountCreated?: (accountId: string) => void
  onStartNewAccount?: () => void
}

export function AccountEditorLayout({
  initialAccountId = null,
  onAccountEmptied,
  onPaymentComplete,
  onAccountCreated,
  onStartNewAccount,
}: AccountEditorLayoutProps) {
  const isLandscape = useIsLandscape()
  const categories = useActiveCategories()
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [tableNumber, setTableNumber] = useState('')
  const {
    accountId,
    flashProductId,
    error,
    isBusy,
    addProduct,
    increaseQuantity,
    decreaseQuantity,
    removeItem,
    emptyAccount,
    loadAccount,
    resetSale,
  } = useAccountEditor(initialAccountId ?? null)

  useCriticalOperationScope(isBusy || paymentOpen)

  const accountData = useAccountWithItems(accountId)
  const activeCategoryId = selectedCategoryId ?? categories?.[0]?.id ?? null
  const products = useActiveProducts(activeCategoryId)
  const tableHydratedForAccount = useRef<string | null>(null)
  const onAccountCreatedRef = useRef(onAccountCreated)
  onAccountCreatedRef.current = onAccountCreated

  useEffect(() => {
    loadAccount(initialAccountId ?? null)
  }, [initialAccountId, loadAccount])

  useEffect(() => {
    if (!selectedCategoryId && categories && categories.length > 0) {
      setSelectedCategoryId(categories[0].id)
    }
  }, [categories, selectedCategoryId])

  useEffect(() => {
    if (accountId && accountData?.account.id === accountId && tableHydratedForAccount.current !== accountId) {
      setTableNumber(accountData.account.tableNumber ?? '')
      tableHydratedForAccount.current = accountId
    }
  }, [accountId, accountData?.account.id, accountData?.account.tableNumber])

  useEffect(() => {
    if (!accountId || tableHydratedForAccount.current !== accountId) {
      return
    }

    const timeoutId = window.setTimeout(() => {
      void setAccountTableNumber(accountId, tableNumber)
    }, 350)

    return () => window.clearTimeout(timeoutId)
  }, [accountId, tableNumber])

  useEffect(() => {
    if (accountId) {
      onAccountCreatedRef.current?.(accountId)
    }
  }, [accountId])

  const quantities = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of accountData?.items ?? []) {
      map[item.productId] = item.quantity
    }
    return map
  }, [accountData?.items])

  if (accountData?.account.status === 'PAID') {
    return <Navigate to={`/cuentas/${accountData.account.id}`} replace />
  }

  if (categories === undefined) {
    return <LoadingState label="Preparando catálogo…" />
  }

  const handleEmpty = () => {
    setTableNumber('')
    void emptyAccount(onAccountEmptied)
  }

  const handlePaid = () => {
    setPaymentOpen(false)
    setTableNumber('')
    tableHydratedForAccount.current = null
    resetSale()
    onPaymentComplete?.()
  }

  const handleStartNewAccount = () => {
    setTableNumber('')
    tableHydratedForAccount.current = null
    resetSale()
    onStartNewAccount?.()
  }

  const accountPanel = (
    <SaleAccountPanel
      accountNumber={accountData?.account.number}
      tableNumber={tableNumber}
      items={accountData?.items ?? []}
      totalCents={accountData?.account.totalCents ?? 0}
      compact={!isLandscape}
      disabled={isBusy || paymentOpen}
      onTableNumberChange={setTableNumber}
      onIncrease={(itemId) => void increaseQuantity(itemId, onAccountEmptied)}
      onDecrease={(itemId) => void decreaseQuantity(itemId, onAccountEmptied)}
      onRemove={(itemId) => void removeItem(itemId, onAccountEmptied)}
      onEmptyAccount={() => void handleEmpty()}
      onStartNewAccount={accountId && accountData && accountData.items.length > 0 ? handleStartNewAccount : undefined}
      onCharge={() => {
        if (accountId && accountData && accountData.items.length > 0) {
          setPaymentOpen(true)
        }
      }}
    />
  )

  const productsPanel =
    products === undefined || !activeCategoryId ? (
      <LoadingState />
    ) : (
      <>
        {error ? (
          <p className="border-b border-red-900/40 bg-red-950/30 px-4 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}
        <ProductGrid
          products={products}
          quantities={quantities}
          flashProductId={flashProductId}
          disabled={isBusy || paymentOpen}
          onProductPress={(productId) => void addProduct(productId, tableNumber)}
        />
      </>
    )

  const layout = isLandscape ? (
    <div className="grid h-full min-h-0 min-w-0 grid-cols-[minmax(7.5rem,11rem)_minmax(0,1fr)_minmax(16rem,22rem)] gap-3 overflow-hidden p-3">
      <Panel title="Categorías" className="min-h-0">
        <CategorySelector
          categories={categories}
          selectedId={activeCategoryId}
          onSelect={setSelectedCategoryId}
        />
      </Panel>

      <Panel title="Productos" className="min-h-0">
        {productsPanel}
      </Panel>

      <Panel title="Cuenta" className="min-h-0">
        {accountPanel}
      </Panel>
    </div>
  ) : (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-3 p-3">
      <Panel title="Categorías">
        <CategorySelector
          categories={categories}
          selectedId={activeCategoryId}
          onSelect={setSelectedCategoryId}
          layout="horizontal"
        />
      </Panel>

      <Panel title="Productos" className="min-h-0 flex-1">
        {productsPanel}
      </Panel>

      <Panel title="Cuenta" className="max-h-[40vh] min-h-[12rem]">
        {accountPanel}
      </Panel>
    </div>
  )

  return (
    <>
      {layout}
      {accountId && accountData ? (
        <PaymentModal
          open={paymentOpen}
          accountId={accountId}
          accountNumber={accountData.account.number}
          tableNumber={tableNumber}
          totalCents={accountData.account.totalCents}
          onClose={() => setPaymentOpen(false)}
          onPaid={handlePaid}
        />
      ) : null}
    </>
  )
}
