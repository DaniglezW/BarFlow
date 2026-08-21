import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/app/AppShell'
import { SalePage } from '@/features/sale/pages/SalePage'
import { AccountsPage } from '@/features/accounts/pages/AccountsPage'
import { AccountDetailPage } from '@/features/accounts/pages/AccountDetailPage'
import { StatisticsPage } from '@/features/statistics/pages/StatisticsPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { CatalogLayout } from '@/features/catalog/components/CatalogLayout'
import { ProductsPage } from '@/features/catalog/products/pages/ProductsPage'
import { CategoriesPage } from '@/features/catalog/categories/pages/CategoriesPage'
import { BackupsPage } from '@/features/settings/pages/BackupsPage'

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/venta" replace />} />
        <Route path="/venta/:accountId?" element={<SalePage />} />
        <Route path="/cuentas" element={<AccountsPage />} />
        <Route path="/cuentas/:accountId" element={<AccountDetailPage />} />
        <Route path="/estadisticas" element={<StatisticsPage />} />
        <Route path="/catalogo" element={<CatalogLayout />}>
          <Route index element={<Navigate to="productos" replace />} />
          <Route path="productos" element={<ProductsPage />} />
          <Route path="categorias" element={<CategoriesPage />} />
        </Route>
        <Route path="/configuracion" element={<SettingsPage />} />
        <Route path="/configuracion/productos" element={<Navigate to="/catalogo/productos" replace />} />
        <Route path="/configuracion/categorias" element={<Navigate to="/catalogo/categorias" replace />} />
        <Route path="/configuracion/copias" element={<BackupsPage />} />
        <Route path="*" element={<Navigate to="/venta" replace />} />
      </Route>
    </Routes>
  )
}
