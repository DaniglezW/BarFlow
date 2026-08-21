import { db } from '@/db/database'
import type { Category } from '@/types/models'
import { normalizeCategoryIcon } from '@/utils/categoryIcons'
import { createId } from '@/utils/ids'

export async function listCategories(includeInactive = false): Promise<Category[]> {
  const categories = await db.categories.orderBy('sortOrder').toArray()
  if (includeInactive) {
    return categories
  }
  return categories.filter((category) => category.active)
}

export async function getCategoryById(id: string): Promise<Category | undefined> {
  return db.categories.get(id)
}

export async function getNextCategorySortOrder(): Promise<number> {
  const last = await db.categories.orderBy('sortOrder').last()
  return (last?.sortOrder ?? 0) + 1
}

export async function createCategory(name: string, icon?: string): Promise<Category> {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new Error('El nombre de la categoría es obligatorio.')
  }

  const now = Date.now()
  const category: Category = {
    id: createId(),
    name: trimmed,
    icon: normalizeCategoryIcon(icon),
    sortOrder: await getNextCategorySortOrder(),
    active: true,
    createdAt: now,
    updatedAt: now,
  }

  await db.categories.add(category)
  return category
}

export async function updateCategory(
  id: string,
  patch: Pick<Partial<Category>, 'name' | 'icon' | 'active' | 'sortOrder'>,
): Promise<void> {
  const trimmedName = patch.name?.trim()
  if (patch.name !== undefined && !trimmedName) {
    throw new Error('El nombre de la categoría es obligatorio.')
  }

  await db.categories.update(id, {
    ...patch,
    ...(trimmedName ? { name: trimmedName } : {}),
    ...(patch.icon !== undefined ? { icon: normalizeCategoryIcon(patch.icon) } : {}),
    updatedAt: Date.now(),
  })
}

export async function setCategoryActive(id: string, active: boolean): Promise<void> {
  await updateCategory(id, { active })
}

export async function reorderCategory(id: string, direction: 'up' | 'down'): Promise<void> {
  const categories = await db.categories.orderBy('sortOrder').toArray()
  const index = categories.findIndex((category) => category.id === id)
  if (index < 0) {
    return
  }

  const swapIndex = direction === 'up' ? index - 1 : index + 1
  if (swapIndex < 0 || swapIndex >= categories.length) {
    return
  }

  const current = categories[index]
  const target = categories[swapIndex]
  const now = Date.now()

  await db.transaction('rw', db.categories, async () => {
    await db.categories.update(current.id, { sortOrder: target.sortOrder, updatedAt: now })
    await db.categories.update(target.id, { sortOrder: current.sortOrder, updatedAt: now })
  })
}

export async function countProductsInCategory(categoryId: string): Promise<number> {
  return db.products.where('categoryId').equals(categoryId).count()
}
