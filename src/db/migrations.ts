import type { BarFlowDatabase } from './database'
import { SCHEMA_V1 } from './schema'
import { DEFAULT_APP_PALETTE } from '@/types/models'
import { DEFAULT_CATEGORY_ICON } from '@/utils/categoryIcons'

export function applyMigrations(db: BarFlowDatabase): void {
  db.version(1).stores(SCHEMA_V1)
  db.version(2)
    .stores(SCHEMA_V1)
    .upgrade(async (transaction) => {
      await transaction
        .table('accounts')
        .toCollection()
        .modify((account: { tableNumber?: string | null }) => {
          if (account.tableNumber === undefined) {
            account.tableNumber = null
          }
        })
    })
  db.version(3)
    .stores(SCHEMA_V1)
    .upgrade(async (transaction) => {
      await transaction.table('settings').toCollection().modify((settings: Record<string, unknown>) => {
        if (!settings.brandPrimary) {
          settings.brandPrimary = DEFAULT_APP_PALETTE.colorAccent
        }
        if (!settings.brandSecondary) {
          settings.brandSecondary = '#38bdf8'
        }
        if (!settings.brandTertiary) {
          settings.brandTertiary = '#7dd3fc'
        }
      })
    })
  db.version(4)
    .stores(SCHEMA_V1)
    .upgrade(async (transaction) => {
      await transaction.table('settings').toCollection().modify((settings: Record<string, unknown>) => {
        if (typeof settings.colorBg !== 'string') {
          settings.colorBg = DEFAULT_APP_PALETTE.colorBg
        }
        if (typeof settings.colorSurface !== 'string') {
          settings.colorSurface = DEFAULT_APP_PALETTE.colorSurface
        }
        if (typeof settings.colorText !== 'string') {
          settings.colorText = DEFAULT_APP_PALETTE.colorText
        }
        if (typeof settings.colorAccent !== 'string') {
          settings.colorAccent =
            typeof settings.brandPrimary === 'string'
              ? settings.brandPrimary
              : DEFAULT_APP_PALETTE.colorAccent
        }
      })

      await transaction
        .table('categories')
        .toCollection()
        .modify((category: { icon?: string }) => {
          if (!category.icon) {
            category.icon = DEFAULT_CATEGORY_ICON
          }
        })
    })
}
