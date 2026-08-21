import { describe, expect, it } from 'vitest'
import { buildSalesCsvContent } from '@/services/csvExportService'

describe('csvExportService', () => {
  it('builds CSV with BOM and escaped fields', () => {
    const content = buildSalesCsvContent([
      {
        date: '21/08/2026',
        time: '14:32',
        accountNumber: '#001',
        tableNumber: '4',
        productName: 'Cerveza " especial"',
        quantity: 2,
        unitPriceCents: 200,
        subtotalCents: 400,
        accountTotalCents: 850,
        paymentMethod: 'Efectivo',
      },
    ])

    expect(content.startsWith('\uFEFF')).toBe(true)
    expect(content).toContain('fecha;hora;numero_cuenta;mesa;producto;cantidad;precio_unitario;subtotal;total_cuenta;metodo_pago')
    expect(content).toContain('"Cerveza "" especial"""')
    expect(content).toContain('2,00')
    expect(content).toContain('8,50')
  })

  it('escapes separator inside values', () => {
    const content = buildSalesCsvContent([
      {
        date: '21/08/2026',
        time: '10:00',
        accountNumber: '#002',
        tableNumber: '12',
        productName: 'Tapa; mixta',
        quantity: 1,
        unitPriceCents: 300,
        subtotalCents: 300,
        accountTotalCents: 300,
        paymentMethod: 'Tarjeta',
      },
    ])

    expect(content).toContain('"Tapa; mixta"')
  })
})
