import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PaidAccountDetail } from '@/features/accounts/components/PaidAccountDetail'
import { LoadingState } from '@/components/feedback/LoadingState'
import { EmptyState } from '@/components/feedback/EmptyState'
import { useAccountWithItems } from '@/hooks/useCatalog'

export function AccountDetailPage() {
  const { accountId } = useParams()
  const accountData = useAccountWithItems(accountId ?? null)

  if (!accountId) {
    return (
      <div className="p-3">
        <EmptyState title="Cuenta no encontrada" description="Identificador de cuenta inválido." />
      </div>
    )
  }

  if (accountData === undefined) {
    return (
      <div className="p-3">
        <LoadingState label="Cargando cuenta…" />
      </div>
    )
  }

  if (!accountData) {
    return (
      <div className="p-3">
        <EmptyState
          title="Cuenta no encontrada"
          description="Puede haber sido vaciada o eliminada."
          action={
            <Link
              to="/cuentas"
              className="inline-flex min-h-12 items-center rounded-xl bg-brand-500 px-5 font-semibold text-white"
            >
              Volver a cuentas
            </Link>
          }
        />
      </div>
    )
  }

  if (accountData.account.status === 'OPEN') {
    return <Navigate to={`/venta/${accountId}`} replace />
  }

  return (
    <div className="h-full overflow-auto">
      <div className="px-3 pt-3">
        <Link
          to="/cuentas"
          className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-slate-200"
          aria-label="Volver"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
      </div>
      <PaidAccountDetail account={accountData.account} items={accountData.items} />
    </div>
  )
}
