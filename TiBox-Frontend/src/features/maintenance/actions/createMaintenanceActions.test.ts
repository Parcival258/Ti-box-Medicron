import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMaintenanceActions } from './createMaintenanceActions'
import {
  closeMaintenanceRecord,
  createMaintenanceRecord,
  createMaintenanceSchedule,
  createMaintenanceSchedulesBulk,
  getMaintenanceRecords,
  updateMaintenanceClosure,
} from '../services/maintenanceService'
import type { MaintenanceSchedule } from '../types'

vi.mock('@/features/inventory/services/equipmentFailureService', () => ({
  createCorrectiveMaintenanceFromFailure: vi.fn(),
}))

vi.mock('../services/maintenanceService', () => ({
  closeMaintenanceRecord: vi.fn(),
  createEquipmentGroup: vi.fn(),
  createMaintenanceRecord: vi.fn(),
  createMaintenanceSchedule: vi.fn(),
  createMaintenanceSchedulesBulk: vi.fn(),
  deleteEquipmentGroup: vi.fn(),
  deleteMaintenanceAttachment: vi.fn(),
  getEquipmentGroups: vi.fn().mockResolvedValue([]),
  getMaintenanceEquipmentOptions: vi.fn().mockResolvedValue([]),
  getMaintenanceRecordMetrics: vi.fn().mockResolvedValue(null),
  getMaintenanceRecords: vi.fn(),
  getMaintenanceRecordsPage: vi.fn().mockResolvedValue({ data: [], meta: null }),
  getMaintenanceSchedules: vi.fn().mockResolvedValue([]),
  getMaintenanceSchedulesPage: vi.fn().mockResolvedValue({ data: [], meta: null }),
  getMaintenanceScheduleSummary: vi.fn().mockResolvedValue(null),
  updateEquipmentGroup: vi.fn(),
  updateMaintenanceClosure: vi.fn(),
  updateMaintenanceExecution: vi.fn(),
  updateMaintenanceReception: vi.fn(),
  uploadMaintenanceAttachment: vi.fn(),
}))

const schedule: MaintenanceSchedule = {
  assignedTechnician: { id: 'tech-1', name: 'Carlos Ruiz' },
  equipment: {
    brand: 'Dell',
    id: 'eq-1',
    internalCode: 'EQ-001',
    model: 'Latitude',
    type: 'Laptop',
  },
  frequencyMonths: 6,
  id: 'sched-1',
  maintenanceType: 'corrective',
  notes: 'Revisar pantalla',
  priority: 'high',
  scheduledFor: '2026-08-20',
  status: 'in_progress',
}

describe('createMaintenanceActions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls closeMaintenanceRecord instead of updateMaintenanceClosure when finishing an existing schedule record', async () => {
    vi.mocked(getMaintenanceRecords).mockResolvedValue([{ id: 'rec-1' } as never])
    vi.mocked(closeMaintenanceRecord).mockResolvedValue({ id: 'rec-1', status: 'completed' } as never)

    const showSuccess = vi.fn()
    const refreshOperationalData = vi.fn().mockResolvedValue(undefined)
    const actions = createMaintenanceActions({
      maintenanceFilters: {},
      maintenanceScheduleFilters: {},
      refreshDashboard: vi.fn().mockResolvedValue(undefined),
      refreshOperationalData,
      setEquipmentGroups: vi.fn(),
      setMaintenanceEquipment: vi.fn(),
      setMaintenanceMetrics: vi.fn(),
      setMaintenanceRecords: vi.fn(),
      setMaintenanceRecordsMeta: vi.fn(),
      setMaintenanceSchedules: vi.fn(),
      setMaintenanceSchedulesMeta: vi.fn(),
      setMaintenanceScheduleSummary: vi.fn(),
      setMaintenanceStatus: vi.fn(),
      showSuccess,
    })

    const payload = {
      actionsTaken: 'Cambio de bisagra',
      cost: 95000,
      description: 'Pantalla floja',
      diagnosis: 'Bisagra fracturada',
      nextMaintenanceAt: '2027-02-20',
      partsReplaced: 'Kit bisagra',
      performedAt: '2026-08-20',
      performedBy: 'tech-1',
    }

    await actions.handleFinishSchedule(schedule, payload)

    expect(closeMaintenanceRecord).toHaveBeenCalledWith('rec-1', payload)
    expect(updateMaintenanceClosure).not.toHaveBeenCalled()
    expect(createMaintenanceRecord).not.toHaveBeenCalled()
    expect(showSuccess).toHaveBeenCalledWith(
      'Mantenimiento finalizado',
      'El registro tecnico quedo asociado al mantenimiento.'
    )
    expect(refreshOperationalData).toHaveBeenCalled()
  })

  it('creates a closed record when schedule has no linked maintenance record yet', async () => {
    vi.mocked(getMaintenanceRecords).mockResolvedValue([])
    vi.mocked(createMaintenanceRecord).mockResolvedValue({ id: 'rec-2', status: 'completed' } as never)

    const actions = createMaintenanceActions({
      maintenanceFilters: {},
      maintenanceScheduleFilters: {},
      refreshDashboard: vi.fn().mockResolvedValue(undefined),
      refreshOperationalData: vi.fn().mockResolvedValue(undefined),
      setEquipmentGroups: vi.fn(),
      setMaintenanceEquipment: vi.fn(),
      setMaintenanceMetrics: vi.fn(),
      setMaintenanceRecords: vi.fn(),
      setMaintenanceRecordsMeta: vi.fn(),
      setMaintenanceSchedules: vi.fn(),
      setMaintenanceSchedulesMeta: vi.fn(),
      setMaintenanceScheduleSummary: vi.fn(),
      setMaintenanceStatus: vi.fn(),
      showSuccess: vi.fn(),
    })

    await actions.handleFinishSchedule(schedule, {
      actionsTaken: 'Limpieza',
      diagnosis: 'Polvo acumulado',
      performedAt: '2026-08-20',
    })

    expect(createMaintenanceRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        actionsTaken: 'Limpieza',
        closedAt: '2026-08-20',
        currentStage: 'closure',
        diagnosis: 'Polvo acumulado',
        equipmentId: 'eq-1',
        maintenanceScheduleId: 'sched-1',
        status: 'completed',
      })
    )
  })

  it('uses bulk endpoint when scheduling multiple equipment items at once', async () => {
    vi.mocked(createMaintenanceSchedulesBulk).mockResolvedValue([])

    const actions = createMaintenanceActions({
      maintenanceFilters: {},
      maintenanceScheduleFilters: {},
      refreshDashboard: vi.fn().mockResolvedValue(undefined),
      refreshOperationalData: vi.fn().mockResolvedValue(undefined),
      setEquipmentGroups: vi.fn(),
      setMaintenanceEquipment: vi.fn(),
      setMaintenanceMetrics: vi.fn(),
      setMaintenanceRecords: vi.fn(),
      setMaintenanceRecordsMeta: vi.fn(),
      setMaintenanceSchedules: vi.fn(),
      setMaintenanceSchedulesMeta: vi.fn(),
      setMaintenanceScheduleSummary: vi.fn(),
      setMaintenanceStatus: vi.fn(),
      showSuccess: vi.fn(),
    })

    const payloads = [
      { equipmentId: 'eq-1', maintenanceType: 'preventive' as const, scheduledFor: '2026-09-01' },
      { equipmentId: 'eq-2', maintenanceType: 'preventive' as const, scheduledFor: '2026-09-01' },
    ]

    await actions.handleCreateSchedule(payloads)

    expect(createMaintenanceSchedulesBulk).toHaveBeenCalledWith(payloads)
    expect(createMaintenanceSchedule).not.toHaveBeenCalled()
  })
})
