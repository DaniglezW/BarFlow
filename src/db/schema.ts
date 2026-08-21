export const SCHEMA_V1 = {
  categories: '&id, sortOrder, [sortOrder+name]',
  products: '&id, categoryId, sortOrder, [categoryId+sortOrder], updatedAt',
  accounts:
    '&id, &number, status, createdAt, paidAt, [status+createdAt], [status+paidAt]',
  accountItems:
    '&id, accountId, productId, createdAt, [accountId+createdAt], [productId+createdAt]',
  settings: '&id',
} as const

export type BarFlowTable = keyof typeof SCHEMA_V1
