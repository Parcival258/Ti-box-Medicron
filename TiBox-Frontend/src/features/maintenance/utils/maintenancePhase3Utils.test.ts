import { describe, expect, it } from 'vitest'
import type { MaintenanceAttachment, MaintenanceRecord } from '../types'
import { getChecklistTemplateForEquipment } from './maintenanceChecklists'
import { buildMaintenanceReportHtml } from './maintenanceReportPrint'

function makeRecord(overrides: Partial<MaintenanceRecord> = {}): MaintenanceRecord {
  return {
    actionsTaken: 'Limpieza general',
    checklist: [{ checked: true, id: '1', label: 'Limpieza de ventilador' }],
    closedAt: '2026-08-15T15:00:00.000Z',
    componentsCost: '50000',
    componentsUsed: 'Ventilador 12V',
    cost: '70000',
    currentStage: 'closure',
    description: 'Mantenimiento preventivo',
    diagnosis: 'Acumulacion de polvo',
    equipment: {
      brand: 'Lenovo',
      headquarter: { id: 'hq-1', name: 'Sede Norte' },
      id: 'eq-1',
      internalCode: 'EQ-001',
      location: { area: 'TI', office: '101' },
      model: 'ThinkPad',
      type: 'Laptop',
    },
    failureReports: [
      {
        closedAt: null,
        createdAt: '2026-08-14T10:00:00.000Z',
        description: 'Sobrecalentamiento',
        id: 'fr-1',
        priority: 'high',
        status: 'in_review',
        title: 'Equipo se apaga',
      },
    ],
    finalDestination: 'entregado',
    finalEquipmentState: 'Operativo',
    id: 'rec-1',
    initialEquipmentState: 'Con polvo',
    maintenanceType: 'preventive',
    nextMaintenanceAt: '2027-02-15',
    partsReplaced: 'Ventilador 12V',
    performedAt: '2026-08-15T15:00:00.000Z',
    performer: { id: 'u1', name: 'Carlos Tecnico' },
    priority: 'medium',
    receivedAt: '2026-08-15T10:00:00.000Z',
    receivedByName: 'Maria Gomez',
    receivedSignatureImage:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    receptionObservations: 'Sin cargador',
    scheduledDate: '2026-08-15',
    softwareWork: 'BIOS actualizada',
    status: 'completed',
    technicalObservations: 'Temperatura estable',
    ...overrides,
  }
}

describe('maintenance Phase 3 utilities', () => {
  it('selects appropriate checklist template by equipment type', () => {
    const laptop = getChecklistTemplateForEquipment('Laptop')
    const printer = getChecklistTemplateForEquipment('Impresora multifuncional')
    const generic = getChecklistTemplateForEquipment('Lector de codigo')

    expect(laptop.some((item) => item.label.includes('pasta termica'))).toBe(true)
    expect(printer.some((item) => item.label.includes('rodillos'))).toBe(true)
    expect(generic.some((item) => item.label.includes('Inspeccion fisica'))).toBe(true)
    expect(laptop.every((item) => item.checked === false)).toBe(true)
  })

  it('builds printable report HTML with totals, signature, failures, and escaped text', () => {
    const attachments: MaintenanceAttachment[] = [
      {
        createdAt: '2026-08-15T12:00:00.000Z',
        fileName: 'evidencia.png',
        id: 'att-1',
        maintenanceStage: 'execution',
        mimeType: 'image/png',
        sizeBytes: 1200,
      },
    ]

    const html = buildMaintenanceReportHtml(
      makeRecord({ diagnosis: '<script>alert(1)</script>Falla real' }),
      attachments
    )

    expect(html).toContain('Acta de Mantenimiento TI')
    expect(html).toContain('EQ-001')
    expect(html).toContain('Limpieza de ventilador')
    expect(html).toContain('Equipo se apaga')
    expect(html).toContain('evidencia.png')
    expect(html).toContain('<img src="data:image/png;base64,')
    expect(html).toContain('120.000')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;Falla real')
  })
})
