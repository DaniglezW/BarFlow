import { useRef, useState } from 'react'
import { Download, FileUp, RotateCcw, Sheet } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { APP_VERSION } from '@/app/constants'
import { PageHeader } from '@/components/layout/PageHeader'
import { Panel } from '@/components/layout/Panel'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { TouchButton } from '@/components/ui/TouchButton'
import { db, resetLocalDatabase } from '@/db/database'
import {
  exportBackup,
  getBackupSummary,
  importBackup,
  parseBackupContent,
} from '@/services/backupService'
import { exportSalesCsv } from '@/services/csvExportService'
import type { BackupEnvelope } from '@/types/backup'
import { getErrorMessage } from '@/types/errors'
import { formatDateTime } from '@/utils/dates'
import { readFileAsText } from '@/utils/files'
import { useCriticalOperationScope } from '@/app/providers/CriticalOperationProvider'

export function BackupsPage() {
  const settings = useLiveQuery(() => db.settings.get('app'))
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isExportingBackup, setIsExportingBackup] = useState(false)
  const [isExportingCsv, setIsExportingCsv] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [pendingImport, setPendingImport] = useState<BackupEnvelope | null>(null)
  const [importSummary, setImportSummary] = useState<string>('')
  const [resetOpen, setResetOpen] = useState(false)
  const [isResetting, setIsResetting] = useState(false)

  useCriticalOperationScope(isImporting || isExportingBackup || isResetting)

  async function handleExportBackup() {
    setIsExportingBackup(true)
    setError(null)
    setSuccess(null)

    try {
      const { filename } = await exportBackup()
      setSuccess(`Copia exportada: ${filename}`)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsExportingBackup(false)
    }
  }

  async function handleExportCsv() {
    setIsExportingCsv(true)
    setError(null)
    setSuccess(null)

    try {
      const { filename, rowCount } = await exportSalesCsv()
      setSuccess(`CSV exportado: ${filename} (${rowCount} filas)`)
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsExportingCsv(false)
    }
  }

  async function handleFileSelected(file: File | undefined) {
    if (!file) {
      return
    }

    setError(null)
    setSuccess(null)

    try {
      const content = await readFileAsText(file)
      const validation = await parseBackupContent(content)

      if (!validation.valid || !validation.envelope) {
        setError(validation.errors.join(' '))
        return
      }

      setPendingImport(validation.envelope)
      setImportSummary(getBackupSummary(validation.envelope))
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  async function handleConfirmImport() {
    if (!pendingImport || isImporting) {
      return
    }

    setIsImporting(true)
    setError(null)
    setSuccess(null)

    try {
      await importBackup(pendingImport)
      setPendingImport(null)
      setSuccess('Copia de seguridad restaurada correctamente.')
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsImporting(false)
    }
  }

  async function handleReset() {
    if (isResetting) {
      return
    }

    setIsResetting(true)
    setError(null)
    setSuccess(null)

    try {
      await resetLocalDatabase()
      setResetOpen(false)
      setSuccess('Datos locales restablecidos.')
    } catch (caughtError) {
      setError(getErrorMessage(caughtError))
    } finally {
      setIsResetting(false)
    }
  }

  return (
    <div className="h-full min-w-0 overflow-x-hidden overflow-y-auto p-3">
      <div className="mx-auto flex max-w-3xl flex-col gap-3">
        <PageHeader title="Copias de seguridad" />

        <Panel title="Estado">
          <div className="space-y-4 p-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">
                Última copia de seguridad
              </p>
              <p className="text-base text-slate-200">
                {settings?.lastBackupAt
                  ? formatDateTime(settings.lastBackupAt)
                  : 'Sin copias registradas'}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Versión app</p>
              <p className="text-base text-slate-200">{APP_VERSION}</p>
            </div>
            <p className="text-sm text-slate-400">
              Exporta copias fuera de la tablet (USB, correo, almacenamiento externo). Un archivo
              en Descargas del mismo dispositivo no sustituye una copia externa.
            </p>
          </div>
        </Panel>

        {error ? (
          <p className="rounded-xl border border-red-900/40 bg-red-950/30 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        {success ? (
          <p className="rounded-xl border border-emerald-900/40 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
            {success}
          </p>
        ) : null}

        <Panel title="Exportar">
          <div className="grid gap-3 p-4">
            <TouchButton
              variant="primary"
              fullWidth
              disabled={isExportingBackup}
              onClick={() => void handleExportBackup()}
            >
              <span className="inline-flex items-center gap-2">
                <Download className="h-5 w-5" aria-hidden />
                {isExportingBackup ? 'EXPORTANDO…' : 'EXPORTAR COPIA JSON'}
              </span>
            </TouchButton>

            <TouchButton
              variant="secondary"
              fullWidth
              disabled={isExportingCsv}
              onClick={() => void handleExportCsv()}
            >
              <span className="inline-flex items-center gap-2">
                <Sheet className="h-5 w-5" aria-hidden />
                {isExportingCsv ? 'EXPORTANDO…' : 'EXPORTAR VENTAS CSV'}
              </span>
            </TouchButton>
          </div>
        </Panel>

        <Panel title="Importar">
          <div className="space-y-3 p-4">
            <p className="text-sm text-slate-400">
              Importar una copia reemplazará todos los datos actuales. La operación es transaccional:
              si falla, tus datos actuales no se modifican.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => void handleFileSelected(event.target.files?.[0])}
            />

            <TouchButton
              variant="secondary"
              fullWidth
              disabled={isImporting}
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="inline-flex items-center gap-2">
                <FileUp className="h-5 w-5" aria-hidden />
                SELECCIONAR BACKUP JSON
              </span>
            </TouchButton>
          </div>
        </Panel>

        <Panel title="Restablecer">
          <div className="space-y-3 p-4">
            <p className="text-sm text-slate-400">
              Borra cuentas, ventas, productos y categorías de este dispositivo y deja BarFlow como
              al inicio. No se puede deshacer; exporta una copia antes si quieres conservar algo.
            </p>
            <TouchButton
              variant="danger"
              fullWidth
              disabled={isResetting || isImporting}
              onClick={() => setResetOpen(true)}
            >
              <span className="inline-flex items-center gap-2">
                <RotateCcw className="h-5 w-5" aria-hidden />
                {isResetting ? 'RESTABLECIENDO…' : 'BORRAR TODOS LOS DATOS'}
              </span>
            </TouchButton>
          </div>
        </Panel>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Restaurar copia de seguridad"
        message={`Esta acción reemplazará los datos actuales. Contenido: ${importSummary}`}
        confirmLabel={isImporting ? 'Restaurando…' : 'Restaurar'}
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void handleConfirmImport()}
      />

      <ConfirmDialog
        open={resetOpen}
        title="Borrar todos los datos"
        message="Se eliminarán cuentas pendientes, ventas pagadas, productos y categorías. La numeración de cuentas volverá a 1. Esta acción no se puede deshacer."
        confirmLabel={isResetting ? 'Borrando…' : 'Borrar todo'}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => void handleReset()}
      />
    </div>
  )
}
