import {
  createCategory,
  listCategories,
  reorderCategory,
  setCategoryActive,
  updateCategory,
} from '@/repositories/categoryRepository'
import {
  createProduct,
  listProducts,
  listProductsByCategory,
  reorderProduct,
  setProductActive,
  updateProduct,
  type ProductInput,
} from '@/repositories/productRepository'

export const catalogService = {
  listCategories,
  createCategory,
  updateCategory,
  setCategoryActive,
  reorderCategory,
  listProducts,
  listProductsByCategory,
  createProduct,
  updateProduct,
  setProductActive,
  reorderProduct,
}

export type { ProductInput }
