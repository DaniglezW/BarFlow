import { NavLink, Outlet } from 'react-router-dom'
import { FolderTree, Package } from 'lucide-react'

function tabClassName(isActive: boolean): string {
  return [
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors',
    isActive ? 'bg-brand-500 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700',
  ].join(' ')
}

export function CatalogLayout() {
  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden">
      <div className="shrink-0 px-3 pt-3">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-2">
          <NavLink to="/catalogo/productos" className={({ isActive }) => tabClassName(isActive)}>
            <Package className="h-4 w-4 shrink-0" aria-hidden />
            Productos
          </NavLink>
          <NavLink to="/catalogo/categorias" className={({ isActive }) => tabClassName(isActive)}>
            <FolderTree className="h-4 w-4 shrink-0" aria-hidden />
            Categorías
          </NavLink>
        </div>
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <Outlet />
      </div>
    </div>
  )
}
