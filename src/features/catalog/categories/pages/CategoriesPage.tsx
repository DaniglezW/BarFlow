import { useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil } from 'lucide-react'
import { Panel } from '@/components/layout/Panel'
import { EmptyState } from '@/components/feedback/EmptyState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { FormField } from '@/components/ui/FormField'
import { TextInput } from '@/components/ui/TextInput'
import { TouchButton } from '@/components/ui/TouchButton'
import { TouchIconButton } from '@/components/ui/TouchIconButton'
import { IconPicker } from '@/features/catalog/categories/components/IconPicker'
import { CategoryGlyph } from '@/features/catalog/categories/components/CategoryGlyph'
import { DEFAULT_CATEGORY_ICON } from '@/utils/categoryIcons'
import { useAllCategories } from '@/hooks/useCatalog'
import { catalogService } from '@/services/catalogService'
import { getErrorMessage } from '@/types/errors'

export function CategoriesPage() {
  const categories = useAllCategories()
  const [newName, setNewName] = useState('')
  const [newIcon, setNewIcon] = useState<string>(DEFAULT_CATEGORY_ICON)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [editingIcon, setEditingIcon] = useState<string>(DEFAULT_CATEGORY_ICON)
  const [error, setError] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const nameInputRef = useRef<HTMLInputElement>(null)

  const sortedCategories = useMemo(
    () => (categories ? [...categories].sort((a, b) => a.sortOrder - b.sortOrder) : []),
    [categories],
  )

  const visibleCategories = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('es')
    if (!query) {
      return sortedCategories
    }

    return sortedCategories.filter((category) =>
      category.name.toLocaleLowerCase('es').includes(query),
    )
  }, [searchQuery, sortedCategories])

  async function handleCreate() {
    if (!newName.trim()) {
      setNameError('Escribe un nombre para la categoría.')
      nameInputRef.current?.focus()
      return
    }

    setIsSaving(true)
    setError(null)
    setNameError(null)
    try {
      await catalogService.createCategory(newName, newIcon)
      setNewName('')
      setNewIcon(DEFAULT_CATEGORY_ICON)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveEdit(id: string) {
    setIsSaving(true)
    setError(null)
    try {
      await catalogService.updateCategory(id, { name: editingName, icon: editingIcon })
      setEditingId(null)
      setEditingName('')
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleToggleActive(id: string, active: boolean) {
    setError(null)
    try {
      await catalogService.setCategoryActive(id, !active)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    }
  }

  async function handleReorder(id: string, direction: 'up' | 'down') {
    setError(null)
    try {
      await catalogService.reorderCategory(id, direction)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    }
  }

  if (categories === undefined) {
    return (
      <div className="h-full p-3">
        <LoadingState />
      </div>
    )
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto p-3">
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <Panel title="Nueva categoría">
          <div className="space-y-4 p-4">
            <FormField label="Nombre" error={nameError ?? undefined}>
              <TextInput
                ref={nameInputRef}
                value={newName}
                invalid={Boolean(nameError)}
                onChange={(event) => {
                  setNewName(event.target.value)
                  if (nameError) {
                    setNameError(null)
                  }
                }}
                placeholder="Ej. Bebidas"
              />
            </FormField>
            <FormField label="Icono">
              <IconPicker value={newIcon} onChange={setNewIcon} />
            </FormField>
            <TouchButton
              variant="primary"
              fullWidth
              disabled={isSaving}
              onClick={() => void handleCreate()}
            >
              CREAR CATEGORÍA
            </TouchButton>
          </div>
        </Panel>

        {error ? (
          <p className="rounded-xl border border-red-900/40 bg-red-950/30 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <Panel title="Listado">
          {sortedCategories.length === 0 ? (
            <EmptyState
              title="Sin categorías"
              description="Crea la primera categoría para organizar los productos."
            />
          ) : (
            <>
              <div className="border-b border-slate-800 p-4">
                <TextInput
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Buscar categoría…"
                  aria-label="Buscar categoría"
                />
              </div>
              {visibleCategories.length === 0 ? (
                <EmptyState
                  title="Sin resultados"
                  description="No hay categorías que coincidan con la búsqueda."
                />
              ) : (
            <ul className="divide-y divide-slate-800">
              {visibleCategories.map((category) => {
                const isEditing = editingId === category.id
                const fullIndex = sortedCategories.findIndex((item) => item.id === category.id)
                return (
                  <li key={category.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="space-y-3">
                          <TextInput
                            value={editingName}
                            onChange={(event) => setEditingName(event.target.value)}
                          />
                          <IconPicker value={editingIcon} onChange={setEditingIcon} />
                        </div>
                      ) : (
                        <>
                          <p className="flex items-center gap-2 text-lg font-semibold text-slate-100">
                            <CategoryGlyph icon={category.icon} className="h-5 w-5 text-brand-300" />
                            {category.name}
                          </p>
                          <p className="text-sm text-slate-400">
                            Orden {category.sortOrder} ·{' '}
                            {category.active ? 'Activa' : 'Desactivada'}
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
                            disabled={isSaving || !editingName.trim()}
                            onClick={() => void handleSaveEdit(category.id)}
                          >
                            Guardar
                          </TouchButton>
                          <TouchButton
                            size="md"
                            variant="ghost"
                            onClick={() => {
                              setEditingId(null)
                              setEditingName('')
                            }}
                          >
                            Cancelar
                          </TouchButton>
                        </>
                      ) : (
                        <>
                          {fullIndex > 0 ? (
                            <TouchIconButton
                              label="Subir"
                              onClick={() => void handleReorder(category.id, 'up')}
                            >
                              <ArrowUp className="h-5 w-5" />
                            </TouchIconButton>
                          ) : null}
                          {fullIndex < sortedCategories.length - 1 ? (
                            <TouchIconButton
                              label="Bajar"
                              onClick={() => void handleReorder(category.id, 'down')}
                            >
                              <ArrowDown className="h-5 w-5" />
                            </TouchIconButton>
                          ) : null}
                          <TouchIconButton
                            label="Editar"
                            onClick={() => {
                              setEditingId(category.id)
                              setEditingName(category.name)
                              setEditingIcon(category.icon)
                            }}
                          >
                            <Pencil className="h-5 w-5" />
                          </TouchIconButton>
                          <TouchIconButton
                            label={category.active ? 'Desactivar' : 'Activar'}
                            onClick={() => void handleToggleActive(category.id, category.active)}
                          >
                            {category.active ? (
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
