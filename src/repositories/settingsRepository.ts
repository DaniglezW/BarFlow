import { db } from '@/db/database'
import type { AppSettings } from '@/types/models'
import { SETTINGS_ID } from '@/types/models'

export async function getSettings(): Promise<AppSettings | undefined> {
  return db.settings.get(SETTINGS_ID)
}

export async function updateSettings(
  patch: Partial<Omit<AppSettings, 'id'>>,
): Promise<void> {
  await db.settings.update(SETTINGS_ID, {
    ...patch,
    updatedAt: Date.now(),
  })
}
