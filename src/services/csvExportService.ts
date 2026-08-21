import { format } from 'date-fns'
import { db } from '@/db/database'
import { getPaymentMethodLabel } from '@/features/accounts/types'
import { formatAccountNumber, centsToMoneyString } from '@/utils/money'
import { downloadTextFile } from '@/utils/files'

const CSV_SEPARATOR = ';'
const UTF8_BOM = '\uFEFF'

function escapeCsvField(value: string, separator: string): string {
  if (value.includes(separator) || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

function formatCsvMoney(cents: number): string {
  return centsToMoneyString(cents)
}

export function buildSalesCsvContent(
  rows: Array<{
    date: string
    time: string
    accountNumber: string
    tableNumber: string
    productName: string
    quantity: number
    unitPriceCents: number
    subtotalCents: number
    accountTotalCents: number
    paymentMethod: string
  }>,
  separator = CSV_SEPARATOR,
): string {
  const headers = [
    'fecha',
    'hora',
    'numero_cuenta',
    'mesa',
    'producto',
    'cantidad',
    'precio_unitario',
    'subtotal',
    'total_cuenta',
    'metodo_pago',
  ]

  const lines = [
    headers.join(separator),
    ...rows.map((row) =>
      [
        row.date,
        row.time,
        row.accountNumber,
        row.tableNumber,
        row.productName,
        String(row.quantity),
        formatCsvMoney(row.unitPriceCents),
        formatCsvMoney(row.subtotalCents),
        formatCsvMoney(row.accountTotalCents),
        row.paymentMethod,
      ]
        .map((value) => escapeCsvField(value, separator))
        .join(separator),
    ),
  ]

  return UTF8_BOM + lines.join('\r\n')
}

export async function exportSalesCsv(): Promise<{ filename: string; rowCount: number }> {
  const paidAccounts = await db.accounts.where('status').equals('PAID').toArray()
  const rows: Array<{
    date: string
    time: string
    accountNumber: string
    tableNumber: string
    productName: string
    quantity: number
    unitPriceCents: number
    subtotalCents: number
    accountTotalCents: number
    paymentMethod: string
  }> = []

  for (const account of paidAccounts) {
    if (!account.paidAt) {
      continue
    }

    const items = await db.accountItems.where('accountId').equals(account.id).toArray()
    const paymentLabel = getPaymentMethodLabel(account.paymentMethod)

    for (const item of items) {
      rows.push({
        date: format(account.paidAt, 'dd/MM/yyyy'),
        time: format(account.paidAt, 'HH:mm'),
        accountNumber: formatAccountNumber(account.number),
        tableNumber: account.tableNumber ?? '',
        productName: item.productNameSnapshot,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        subtotalCents: item.subtotalCents,
        accountTotalCents: account.totalCents,
        paymentMethod: paymentLabel,
      })
    }
  }

  rows.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date)
    if (dateCompare !== 0) {
      return dateCompare
    }
    return a.time.localeCompare(b.time)
  })

  const filename = `ventas-bar-${format(new Date(), 'yyyy-MM-dd')}.csv`
  const content = buildSalesCsvContent(rows)
  downloadTextFile(filename, content, 'text/csv;charset=utf-8')

  return { filename, rowCount: rows.length }
}
