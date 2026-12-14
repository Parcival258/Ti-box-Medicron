import { describe, expect, it } from 'vitest'
import type { EquipmentGroup, MaintenanceHistoryItem, MaintenanceRecord } from '../types'
import {
  addMonthsToIsoDate,
  buildHistoryChanges,
  completedStageCount,
  getProcessMetrics,
  groupProgress,
  latestRecordByEquipment,
} from './maintenanceProcessUtils'

function makeRecord(overrides: Partial<MaintenanceRecord>): MaintenanceRecord {
  return {
    actionsTaken: null,
    closedAt: null,
    componentsCost: null,
    componentsUsed: null,
    cost: null,
    currentStage: null,
    description: null,
    diagnosis: null,
    equipment: {
      brand: 'Lenovo',
      id: 'eq-1',
      internalCode: 'EQ-001',
      model: 'ThinkPad',
      type: 'Laptop',
    },
    finalDestination: null,
    finalEquipmentState: null,
    id: 'rec-1',
    initialEquipmentState: null,
    maintenanceType: 'preventive',
    nextMaintenanceAt: null,
    partsReplaced: null,
    performedAt: null,
    performer: { id: 'tech-1', name: 'Tecnico' },
    priority: 'medium',
    receivedAt: null,
    receivedByName: null,
    receptionObservations: null,
    scheduledDate: '2026-08-10',
    softwareWork: null,
    status: 'pending',
    technicalObservations: null,
    ...overrides,
  }
}

describe('maintenanceProcessUtils', () => {
  it('computes process metrics across stages and statuses', () => {
    const records = [
      makeRecord({ id: 'r1', status: 'pending', currentStage: null }),
      makeRecord({ id: 'r2', status: 'in_progress', currentStage: 'reception' }),
      makeRecord({ id: 'r3', status: 'in_progress', currentStage: 'execution' }),
      makeRecord({ id: 'r4', status: 'completed', currentStage: 'closure' }),
      makeRecord({ id: 'r5', status: 'cancelled', currentStage: null }),
    ]

    expect(getProcessMetrics(records)).toEqual({
      closed: 1,
      execution: 1,
      notStarted: 1,
      reception: 1,
    })
  })

  it('picks active record over completed record in latestRecordByEquipment and computes groupProgress', () => {
    const records = [
      makeRecord({
        id: 'old-completed',
        equipment: { id: 'eq-1', internalCode: 'EQ-001', type: 'Laptop', brand: null, model: null },
        scheduledDate: '2026-09-01',
        status: 'completed',
      }),
      makeRecord({
        id: 'open-pending',
        equipment: { id: 'eq-1', internalCode: 'EQ-001', type: 'Laptop', brand: null, model: null },
        scheduledDate: '2026-08-01',
        status: 'pending',
      }),
      makeRecord({
        id: 'eq2-completed',
        equipment: { id: 'eq-2', internalCode: 'EQ-002', type: 'Laptop', brand: null, model: null },
        scheduledDate: '2026-08-01',
        status: 'completed',
      }),
    ]

    const latest = latestRecordByEquipment(records)
    expect(latest.map((record) => record.id)).toEqual(['open-pending', 'eq2-completed'])

    const group: EquipmentGroup = {
      description: null,
      equipment: [
        { id: 'eq-1', internalCode: 'EQ-001', type: 'Laptop', brand: null, model: null },
        { id: 'eq-2', internalCode: 'EQ-002', type: 'Laptop', brand: null, model: null },
      ],
      id: 'group-1',
      name: 'Grupo A',
    }

    expect(groupProgress(group, records)).toEqual({ percent: 50, total: 2 })
  })

  it('counts completed stages properly', () => {
    expect(completedStageCount(makeRecord({ currentStage: null, status: 'pending' }))).toBe(0)
    expect(completedStageCount(makeRecord({ currentStage: 'reception', status: 'in_progress' }))).toBe(1)
    expect(completedStageCount(makeRecord({ currentStage: 'execution', status: 'in_progress' }))).toBe(2)
    expect(completedStageCount(makeRecord({ currentStage: 'closure', status: 'completed' }))).toBe(3)
  })

  it('prefers backend group progress when provided', () => {
    const group: EquipmentGroup = {
      description: null,
      equipment: [{ id: 'eq-1', internalCode: 'EQ-001', type: 'Laptop', brand: null, model: null }],
      id: 'group-2',
      name: 'Grupo Backend',
      progress: { completed: 3, percent: 75, total: 4 },
    }

    expect(groupProgress(group, [])).toEqual({ percent: 75, total: 4 })
  })

  it('adds months safely across end-of-month dates', () => {
    expect(addMonthsToIsoDate('2026-08-31', 6)).toBe('2027-02-28')
    expect(addMonthsToIsoDate('2026-03-15', 3)).toBe('2026-06-15')
  })

  it('builds readable field diffs from history items', () => {
    const historyItem: MaintenanceHistoryItem = {
      action: 'maintenance_record.execution_updated',
      createdAt: '2026-08-15T10:00:00.000Z',
      id: 'hist-1',
      newValues: {
        actionsTaken: 'Cambio de pasta termica',
        currentStage: 'execution',
        priority: 'high',
        status: 'in_progress',
      },
      oldValues: {
        actionsTaken: null,
        currentStage: 'reception',
        priority: 'medium',
        status: 'in_progress',
      },
    }

    expect(buildHistoryChanges(historyItem)).toEqual([
      {
        field: 'actionsTaken',
        from: null,
        label: 'Acciones realizadas',
        to: 'Cambio de pasta termica',
      },
      {
        field: 'currentStage',
        from: 'Recepcion',
        label: 'Etapa',
        to: 'Ejecucion',
      },
      {
        field: 'priority',
        from: 'Media',
        label: 'Prioridad',
        to: 'Alta',
      },
    ])
  })
})
