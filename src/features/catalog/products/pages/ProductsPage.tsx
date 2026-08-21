import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react'
import { Panel } from '@/components/layout/Panel'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { FormField } from '@/components/ui/FormField'
import { SelectInput } from '@/components/ui/SelectInput'
import { TextInput } from '@/components/ui/TextInput'
import { TouchButton } from '@/components/ui/TouchButton'
import { TouchIconButton } from '@/components/ui/TouchIconButton'
import { useAllCategories, useAllProducts } from '@/hooks/useCatalog'
import { catalogService } from '@/services/catalogService'
import { getErrorMessage } from '@/types/errors'
import { centsToMoneyString, formatMoney, parseMoneyStringToCents } from '@/utils/money'

export function ProductsPage() {
  const categories = useAllCategories()
  const products = useAllProducts()
  const [name, setName] = useState('')
  const [priceInput, setPriceInput] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editPriceInput, setEditPriceInput] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string
    price?: string
    category?: string
  }>({})
  const [isSaving, setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [listCategoryId, setListCategoryId] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)
  const priceInputRef = useRef<HTMLInputElement>(null)
  const categorySelectRef = useRef<HTMLSelectElement>(null)

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const category of categories ?? []) {
      map.set(category.id, category.name)
    }
    return map
  }, [categories])

  const sortedProducts = useMemo(() => {
    if (!products) {
      return []
    }
    return [...products].sort((a, b) => {
      const categoryOrder =
        (categories?.find((category) => category.id === a.categoryId)?.sortOrder ?? 0) -
        (categories?.find((category) => category.id === b.categoryId)?.sortOrder ?? 0)
      if (categoryOrder !== 0) {
        return categoryOrder
      }
      return a.sortOrder - b.sortOrder
    })
  }, [products, categories])

  const activeCategories = useMemo(
    () => (categories ?? []).filter((category) => category.active),
    [categories],
  )

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('es')

    return sortedProducts.filter((product) => {
      if (listCategoryId && product.categoryId !== listCategoryId) {
        return false
      }

      if (!query) {
        return true
      }

      const categoryName = categoryMap.get(product.categoryId) ?? ''
      return (
        product.name.toLocaleLowerCase('es').includes(query) ||
        categoryName.toLocaleLowerCase('es').includes(query)
      )
    })
  }, [categoryMap, listCategoryId, searchQuery, sortedProducts])

  async function handleCreate() {
    const priceCents = parseMoneyStringToCents(priceInput)
    const nextErrors: { name?: string; price?: string; category?: string } = {}

    if (!name.trim()) {
      nextErrors.name = 'Escribe un nombre.'
    }
    if (priceCents === null) {
      nextErrors.price = 'Introduce un precio válido, por ejemplo 2,50.'
    }
    if (!categoryId) {
      nextErrors.category = 'Selecciona una categoría.'
    }

    if (nextErrors.name || nextErrors.price || nextErrors.category) {
      setFieldErrors(nextErrors)
      setError(null)
      if (nextErrors.name) {
        nameInputRef.current?.focus()
      } else if (nextErrors.price) {
        priceInputRef.current?.focus()
      } else {
        categorySelectRef.current?.focus()
      }
      return
    }

    setIsSaving(true)
    setError(null)
    setFieldErrors({})
    try {
      await catalogService.createProduct({ name, priceCents: priceCents!, categoryId })
      setName('')
      setPriceInput('')
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveEdit(id: string) {
    const priceCents = parseMoneyStringToCents(editPriceInput)
    if (priceCents === null) {
      setError('Introduce un precio válido.')
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await catalogService.updateProduct(id, {
        name: editName,
        priceCents,
        categoryId: editCategoryId,
      })
      setEditingId(null)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleToggleActive(id: string, active: boolean) {
    setError(null)
    try {
      await catalogService.setProductActive(id, !active)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    }
  }

  async function handleReorder(id: string, direction: 'up' | 'down') {
    setError(null)
    try {
      await catalogService.reorderProduct(id, direction)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    }
  }

  if (categories === undefined || products === undefined) {
    return (
      <div className="h-full p-3">
        <LoadingState />
      </div>
    )
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto p-3">
      <div className="mx-auto flex max-w-4xl flex-col gap-3">
        <Panel title="Nuevo producto">
          <div className="grid gap-4 p-4 md:grid-cols-2">
            <FormField label="Nombre" error={fieldErrors.name}>
              <TextInput
                ref={nameInputRef}
                value={name}
                invalid={Boolean(fieldErrors.name)}
                onChange={(event) => {
                  setName(event.target.value)
                  if (fieldErrors.name) {
                    setFieldErrors((current) => ({ ...current, name: undefined }))
                  }
                }}
                placeholder="Ej. Cerveza"
              />
            </FormField>
            <FormField
              label="Precio"
              hint={fieldErrors.price ? undefined : 'Usa coma decimal, por ejemplo 2,50'}
              error={fieldErrors.price}
            >
              <TextInput
                ref={priceInputRef}
                value={priceInput}
                invalid={Boolean(fieldErrors.price)}
                onChange={(event) => {
                  setPriceInput(event.target.value)
                  if (fieldErrors.price) {
                    setFieldErrors((current) => ({ ...current, price: undefined }))
                  }
                }}
                inputMode="decimal"
                placeholder="2,50"
              />
            </FormField>
            <FormField label="Categoría" error={fieldErrors.category}>
              <SelectInput
                ref={categorySelectRef}
                value={categoryId}
                invalid={Boolean(fieldErrors.category)}
                onChange={(event) => {
                  setCategoryId(event.target.value)
                  if (fieldErrors.category) {
                    setFieldErrors((current) => ({ ...current, category: undefined }))
                  }
                }}
              >
                <option value="">Selecciona…</option>
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <div className="flex items-end">
              <TouchButton
                variant="primary"
                fullWidth
                disabled={isSaving}
                onClick={() => void handleCreate()}
              >
                CREAR PRODUCTO
              </TouchButton>
            </div>
          </div>
        </Panel>

        {error ? (
          <p className="rounded-xl border border-red-900/40 bg-red-950/30 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <Panel title="Listado">
          {sortedProducts.length === 0 ? (
            <EmptyState
              title="Sin productos"
              description="Crea productos para mostrarlos en la pantalla de venta."
            />
          ) : (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-3 border-b border-slate-800 p-4">
                <TextInput
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar producto…"
                  aria-label="Buscar producto"
                />
                <SelectInput
                  value={listCategoryId}
                  onChange={(event) => setListCategoryId(event.target.value)}
                  aria-label="Filtrar por categoría"
                >
                  <option value="">Todas</option>
                  {(categories ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </SelectInput>
              </div>
              {!listCategoryId ? (
                <p className="border-b border-slate-800 px-4 py-2 text-sm text-slate-500">
                  Filtra por una categoría para cambiar el orden de los productos.
                </p>
              ) : null}
              {visibleProducts.length === 0 ? (
                <EmptyState
                  title="Sin resultados"
                  description="No hay productos que coincidan con la búsqueda o el filtro."
                />
              ) : (
            <ul className="divide-y divide-slate-800">
              {visibleProducts.map((product) => {
                const siblings = listCategoryId
                  ? sortedProducts.filter((item) => item.categoryId === product.categoryId)
                  : []
                const siblingIndex = siblings.findIndex((item) => item.id === product.id)
                const canReorder = Boolean(listCategoryId) && siblings.length > 1
                const isEditing = editingId === product.id

                return (
                  <li key={product.id} className="flex flex-col gap-3 px-4 py-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="grid gap-3 md:grid-cols-3">
                          <TextInput
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                          />
                          <TextInput
                            value={editPriceInput}
                            onChange={(event) => setEditPriceInput(event.target.value)}
                            inputMode="decimal"
                          />
                          <SelectInput
                            value={editCategoryId}
                            onChange={(event) => setEditCategoryId(event.target.value)}
                          >
                            {(categories ?? []).map((category) => (
                              <option key={category.id} value={category.id}>
                                {category.name}
                              </option>
                            ))}
                          </SelectInput>
                        </div>
                      ) : (
                        <>
                          <p className="text-lg font-semibold text-slate-100">{product.name}</p>
                          <p className="text-sm text-slate-400">
                            {formatMoney(product.priceCents)} ·{' '}
                            {categoryMap.get(product.categoryId) ?? 'Sin categoría'} ·{' '}
                            {product.active ? 'Activo' : 'Desactivado'}
                          </p>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isEditing ? (
                        <>
                          <TouchButton
                            size="md"
                            variant="primary"
                            disabled={isSaving}
                            onClick={() => void handleSaveEdit(product.id)}
                          >
                            Guardar
                          </TouchButton>
                          <TouchButton
                            size="md"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            Cancelar
                          </TouchButton>
                        </>
                      ) : (
                        <>
                          {canReorder && siblingIndex > 0 ? (
                            <TouchIconButton
                              label="Subir"
                              onClick={() => void handleReorder(product.id, 'up')}
                            >
                              <ArrowUp className="h-5 w-5" />
                            </TouchIconButton>
                          ) : null}
                          {canReorder && siblingIndex < siblings.length - 1 ? (
                            <TouchIconButton
                              label="Bajar"
                              onClick={() => void handleReorder(product.id, 'down')}
                            >
                              <ArrowDown className="h-5 w-5" />
                            </TouchIconButton>
                          ) : null}
                          <TouchIconButton
                            label="Editar"
                            onClick={() => {
                              setEditingId(product.id)
                              setEditName(product.name)
                              setEditPriceInput(centsToMoneyString(product.priceCents))
                              setEditCategoryId(product.categoryId)
                            }}
                          >
                            <Pencil className="h-5 w-5" />
                          </TouchIconButton>
                          <TouchIconButton
                            label={product.active ? 'Desactivar' : 'Activar'}
                            onClick={() => void handleToggleActive(product.id, product.active)}
                          >
                            {product.active ? (
                              <EyeOff className="h-5 w-5" />
                            ) : (
                              <Eye className="h-5 w-5" />
                            )}
                          </TouchIconButton>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
              )}
            </>
          )}
        </Panel>
      </div>
    </div>
  )
}
