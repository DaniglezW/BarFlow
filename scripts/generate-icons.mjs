import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const iconsDir = path.resolve(__dirname, '../public/icons')

const placeholderPng = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

async function main() {
  await mkdir(iconsDir, { recursive: true })

  for (const filename of ['icon-192.png', 'icon-512.png', 'icon-512-maskable.png']) {
    await writeFile(path.join(iconsDir, filename), placeholderPng)
  }

  console.log('[icons] Placeholder PNG creados en public/icons')
}

void main()
