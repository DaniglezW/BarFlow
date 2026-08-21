import { useNavigate, useParams } from 'react-router-dom'
import { AccountEditorLayout } from '@/features/sale/components/AccountEditorLayout'

export function SalePage() {
  const { accountId: routeAccountId } = useParams()
  const navigate = useNavigate()

  function goToNewSale() {
    navigate('/venta', { replace: true })
  }

  return (
    <AccountEditorLayout
      initialAccountId={routeAccountId ?? null}
      onAccountEmptied={goToNewSale}
      onPaymentComplete={goToNewSale}
      onStartNewAccount={goToNewSale}
      onAccountCreated={(createdId) => {
        if (createdId !== routeAccountId) {
          navigate(`/venta/${createdId}`, { replace: true })
        }
      }}
    />
  )
}
