import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MaintenancePage } from './MaintenancePage'
import { MaintenanceScheduleFormModal } from '../components/MaintenanceScheduleFormModal'
import { getMaintenanceAttachments, getMaintenanceHistory } from '../services/maintenanceService'
import type {
  EquipmentGroup,
  MaintenanceRecord,
  MaintenanceSchedule,
  MaintenanceScheduleCatalogs,
} from '../types'

vi.mock('../services/maintenanceService', async () => {
  const actual = await vi.importActual<typeof import('../services/maintenanceService')>(
    '../services/maintenanceService'
  )
  return {
    ...actual,
    getMaintenanceAttachments: vi.fn(),
    getMaintenanceHistory: vi.fn(),
  }
})

function buildRecord(overrides: Partial<MaintenanceRecord>): MaintenanceRecord {
  return {
    actionsTaken: null,
    closedAt: null,
    componentsCost: null,
    componentsUsed: null,
    cost: null,
    currentStage: 'reception',
    description: 'Descripcion base',
    diagnosis: null,
    equipment: {
      brand: 'Dell',
      headquarter: { id: 'hq-1', name: 'Sede Principal' },
      id: 'eq-1',
      internalCode: 'EQ-001',
      location: { area: 'Soporte', office: '101' },
      model: 'Latitude',
      type: 'Laptop',
    },
    finalDestination: null,
    finalEquipmentState: null,
    id: 'rec-1',
    initialEquipmentState: 'Estado inicial base',
    maintenanceType: 'preventive',
    nextMaintenanceAt: null,
    partsReplaced: null,
    performedAt: null,
    performer: { id: 'tech-1', name: 'Tecnico 1' },
    priority: 'medium',
    receivedAt: '2026-08-10',
    receivedByName: null,
    receptionObservations: 'Obs base',
    scheduledDate: '2026-08-10',
    softwareWork: null,
    status: 'in_progress',
    technicalObservations: null,
    ...overrides,
  }
}

const groups: EquipmentGroup[] = [
  {
    description: 'Equipos soporte',
    equipment: [{ brand: 'Dell', id: 'eq-1', internalCode: 'EQ-001', model: 'Latitude', type: 'Laptop' }],
    id: 'grp-1',
    name: 'Grupo Soporte',
  },
]

describe('MaintenancePage', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.mocked(getMaintenanceAttachments).mockResolvedValue([])
    vi.mocked(getMaintenanceHistory).mockResolvedValue([])
  })

  it('resets stage form state when switching between maintenance records', async () => {
    const recordA = buildRecord({
      description: 'Descripcion equipo A',
      equipment: {
        brand: 'Dell',
        headquarter: { id: 'hq-1', name: 'Sede Principal' },
        id: 'eq-a',
        internalCode: 'EQ-AAA',
        location: { area: 'Sistemas', office: '201' },
        model: 'Latitude',
        type: 'Laptop',
      },
      id: 'rec-a',
      initialEquipmentState: 'Bueno A',
      receptionObservations: 'Sin novedad A',
    })
    const recordB = buildRecord({
      description: 'Descripcion equipo B',
      equipment: {
        brand: 'HP',
        headquarter: { id: 'hq-1', name: 'Sede Principal' },
        id: 'eq-b',
        internalCode: 'EQ-BBB',
        location: { area: 'Contabilidad', office: '302' },
        model: 'EliteBook',
        type: 'Laptop',
      },
      id: 'rec-b',
      initialEquipmentState: 'Carcasa rayada B',
      receptionObservations: 'Falta cargador B',
    })

    render(
      <MaintenancePage
        canClose
        canCreate
        canManageGroups
        canUpdate
        catalogs={null}
        equipment={[]}
        equipmentGroups={groups}
        filters={{}}
        records={[recordA, recordB]}
        requestConfirmation={vi.fn()}
        schedules={[]}
        status="ready"
        onCancel={vi.fn()}
        onChangeFilters={vi.fn()}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onCreateSchedule={vi.fn()}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
        onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
        onFinish={vi.fn().mockResolvedValue(undefined)}
        onMarkPending={vi.fn()}
        onReschedule={vi.fn()}
        onScheduleGroup={vi.fn()}
        onStart={vi.fn()}
        onUpdateClosure={vi.fn().mockResolvedValue(undefined)}
        onUpdateExecution={vi.fn().mockResolvedValue(undefined)}
        onUpdateGroup={vi.fn().mockResolvedValue(undefined)}
        onUpdateReception={vi.fn().mockResolvedValue(undefined)}
        onUploadEvidence={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByLabelText('Estado inicial del equipo')).toHaveValue('Bueno A')
    expect(screen.getByLabelText('Observaciones')).toHaveValue('Sin novedad A')

    fireEvent.click(screen.getByText('EQ-BBB'))

    await waitFor(() => {
      expect(screen.getByLabelText('Estado inicial del equipo')).toHaveValue('Carcasa rayada B')
      expect(screen.getByLabelText('Observaciones')).toHaveValue('Falta cargador B')
      expect(screen.getByLabelText('Descripcion general')).toHaveValue('Descripcion equipo B')
    })
  })

  it('locks closed records and hides group management controls without permission', () => {
    const completedRecord = buildRecord({
      currentStage: 'closure',
      id: 'rec-closed',
      status: 'completed',
    })

    render(
      <MaintenancePage
        canClose={false}
        canCreate={false}
        canManageGroups={false}
        canUpdate={false}
        catalogs={null}
        equipment={[]}
        equipmentGroups={groups}
        filters={{}}
        records={[completedRecord]}
        requestConfirmation={vi.fn()}
        schedules={[]}
        status="ready"
        onCancel={vi.fn()}
        onChangeFilters={vi.fn()}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onCreateSchedule={vi.fn()}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
        onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
        onFinish={vi.fn().mockResolvedValue(undefined)}
        onMarkPending={vi.fn()}
        onReschedule={vi.fn()}
        onScheduleGroup={vi.fn()}
        onStart={vi.fn()}
        onUpdateClosure={vi.fn().mockResolvedValue(undefined)}
        onUpdateExecution={vi.fn().mockResolvedValue(undefined)}
        onUpdateGroup={vi.fn().mockResolvedValue(undefined)}
        onUpdateReception={vi.fn().mockResolvedValue(undefined)}
        onUploadEvidence={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText(/Proceso cerrado — modo solo lectura/i)).toBeInTheDocument()
    expect(screen.getByLabelText('Estado final del equipo')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Cerrar mantenimiento' })).not.toBeInTheDocument()
    expect(screen.queryByText('Adjuntar')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Paso 1/i }))
    expect(screen.getByLabelText('Estado inicial del equipo')).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Guardar recepcion' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Grupos de equipos/i }))

    expect(screen.queryByText('Crear grupo')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar' })).not.toBeInTheDocument()
  })

  it('excludes terminal statuses when creating a new maintenance schedule', () => {
    const catalogs: MaintenanceScheduleCatalogs = {
      maintenanceTypes: [
        { label: 'Preventivo', value: 'preventive' },
        { label: 'Correctivo', value: 'corrective' },
      ],
      priorities: [{ label: 'Media', value: 'medium' }],
      statuses: [
        { label: 'Programado', value: 'scheduled' },
        { label: 'Pendiente', value: 'pending' },
        { label: 'En proceso', value: 'in_progress' },
        { label: 'Finalizado', value: 'completed' },
        { label: 'Cancelado', value: 'cancelled' },
        { label: 'Reprogramado', value: 'rescheduled' },
        { label: 'Vencido', value: 'overdue' },
      ],
    }

    render(
      <MaintenanceScheduleFormModal
        catalogs={catalogs}
        equipment={[]}
        equipmentCatalogs={null}
        equipmentGroups={[]}
        isOpen
        onClose={vi.fn()}
        onSubmit={vi.fn().mockResolvedValue(undefined)}
      />
    )

    const statusSelect = screen.getByLabelText('Estado')
    const optionValues = Array.from(statusSelect.querySelectorAll('option')).map((option) => option.value)

    expect(optionValues).toContain('scheduled')
    expect(optionValues).toContain('pending')
    expect(optionValues).toContain('in_progress')
    expect(optionValues).toContain('rescheduled')
    expect(optionValues).not.toContain('completed')
    expect(optionValues).not.toContain('cancelled')
    expect(optionValues).not.toContain('overdue')
  })

  it('opens linked process from schedule row click and filters context actions by status', async () => {
    const schedule: MaintenanceSchedule = {
      assignedTechnician: { id: 'tech-1', name: 'Tecnico 1' },
      equipment: {
        brand: 'HP',
        id: 'eq-2',
        internalCode: 'EQ-200',
        model: 'ProBook',
        type: 'Laptop',
      },
      frequencyMonths: 6,
      id: 'sched-200',
      maintenanceType: 'corrective',
      notes: 'Cambio de disco',
      priority: 'high',
      scheduledFor: '2026-09-01',
      status: 'in_progress',
    }
    const linkedRecord = buildRecord({
      currentStage: 'execution',
      equipment: {
        brand: 'HP',
        headquarter: { id: 'hq-1', name: 'Sede Principal' },
        id: 'eq-2',
        internalCode: 'EQ-200',
        location: { area: 'Soporte', office: '101' },
        model: 'ProBook',
        type: 'Laptop',
      },
      id: 'rec-200',
      maintenanceScheduleId: 'sched-200',
      maintenanceType: 'corrective',
      status: 'in_progress',
    })

    render(
      <MaintenancePage
        canClose
        canCreate
        canManageGroups
        canUpdate
        catalogs={null}
        equipment={[]}
        equipmentGroups={groups}
        filters={{ maintenanceType: 'preventive', page: 1, perPage: 20 }}
        records={[linkedRecord]}
        recordsMeta={{ currentPage: 1, lastPage: 2, perPage: 20, total: 25 }}
        requestConfirmation={vi.fn()}
        schedules={[schedule]}
        scheduleSummary={{ inProgress: 1, open: 1, overdue: 0, scheduled: 0, tomorrow: 0 }}
        status="ready"
        onCancel={vi.fn()}
        onChangeFilters={vi.fn()}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onCreateSchedule={vi.fn()}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
        onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
        onFinish={vi.fn().mockResolvedValue(undefined)}
        onMarkPending={vi.fn()}
        onReschedule={vi.fn()}
        onScheduleGroup={vi.fn()}
        onStart={vi.fn()}
        onUpdateClosure={vi.fn().mockResolvedValue(undefined)}
        onUpdateExecution={vi.fn().mockResolvedValue(undefined)}
        onUpdateGroup={vi.fn().mockResolvedValue(undefined)}
        onUpdateReception={vi.fn().mockResolvedValue(undefined)}
        onUploadEvidence={vi.fn().mockResolvedValue(undefined)}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /Programacion/i }))

    const actionButton = screen.getAllByRole('button', {
      name: /Acciones para EQ-200/i,
    })[0]
    fireEvent.click(actionButton)

    expect(screen.getByRole('menuitem', { name: 'Abrir proceso' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Iniciar' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Marcar pendiente' })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Reprogramar' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Finalizar' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('menuitem', { name: 'Abrir proceso' }))

    await waitFor(() => {
      expect(screen.getByText(/EQ-200 \/ Laptop/i)).toBeInTheDocument()
      expect(screen.getByLabelText('Actividades realizadas')).toBeInTheDocument()
    })
  })

  it('renders readable history diffs, pagination controls, and frequency-based closure recurrence', async () => {
    vi.mocked(getMaintenanceHistory).mockResolvedValue([
      {
        action: 'maintenance_record.execution_updated',
        createdAt: '2026-08-15T10:00:00.000Z',
        id: 'hist-1',
        newValues: { currentStage: 'execution', diagnosis: 'Disco lento' },
        oldValues: { currentStage: 'reception', diagnosis: null },
        user: { id: 'u1', name: 'Ana Soporte' },
      },
    ])

    const onUpdateClosure = vi.fn().mockResolvedValue(undefined)
    const onChangeFilters = vi.fn()
    const record = buildRecord({
      closedAt: null,
      currentStage: 'closure',
      id: 'rec-recur',
      maintenanceSchedule: { frequencyMonths: 6, id: 'sched-recur' },
      maintenanceScheduleId: 'sched-recur',
      nextMaintenanceAt: null,
      receivedAt: '2026-08-10',
      status: 'in_progress',
    })

    render(
      <MaintenancePage
        canClose
        canCreate
        canManageGroups
        canUpdate
        catalogs={null}
        equipment={[]}
        equipmentGroups={groups}
        filters={{ maintenanceType: 'preventive', page: 1, perPage: 20, status: 'in_progress' }}
        records={[record]}
        recordsMeta={{ currentPage: 1, lastPage: 2, perPage: 20, total: 25 }}
        requestConfirmation={vi.fn()}
        schedules={[]}
        status="ready"
        onCancel={vi.fn()}
        onChangeFilters={onChangeFilters}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onCreateSchedule={vi.fn()}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
        onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
        onFinish={vi.fn().mockResolvedValue(undefined)}
        onMarkPending={vi.fn()}
        onReschedule={vi.fn()}
        onScheduleGroup={vi.fn()}
        onStart={vi.fn()}
        onUpdateClosure={onUpdateClosure}
        onUpdateExecution={vi.fn().mockResolvedValue(undefined)}
        onUpdateGroup={vi.fn().mockResolvedValue(undefined)}
        onUpdateReception={vi.fn().mockResolvedValue(undefined)}
        onUploadEvidence={vi.fn().mockResolvedValue(undefined)}
      />
    )

    await waitFor(() => {
      expect(screen.getByText(/Disco lento/i)).toBeInTheDocument()
      expect(screen.getByText(/Diagnostico:/i)).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(onChangeFilters).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }))

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }))
    expect(onChangeFilters).toHaveBeenCalledWith({
      maintenanceType: 'preventive',
      page: 1,
      perPage: 20,
    })

    fireEvent.click(screen.getByRole('button', { name: /Paso 3/i }))
    expect(screen.getByText(/Frecuencia configurada: cada 6 meses/i)).toBeInTheDocument()
    const recurrenceCheckbox = screen.getByRole('checkbox')
    expect(recurrenceCheckbox).toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar mantenimiento' }))

    await waitFor(() => {
      expect(onUpdateClosure).toHaveBeenCalledWith(
        'rec-recur',
        expect.objectContaining({
          scheduleNextMaintenance: true,
        })
      )
    })
  })

  it('renders KPI bar, CSV export, execution checklist + split costs, linked failures, print button, and calendar view', async () => {
    const onUpdateExecution = vi.fn().mockResolvedValue(undefined)
    const onChangeScheduleFilters = vi.fn()
    const now = new Date()
    const currentMonthDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-15`

    const record = buildRecord({
      componentsCost: '30000',
      cost: '45000',
      currentStage: 'execution',
      failureReports: [
        {
          closedAt: null,
          createdAt: '2026-08-14T10:00:00.000Z',
          description: 'No da video',
          id: 'fr-1',
          priority: 'high',
          status: 'in_review',
          title: 'Sin señal HDMI',
        },
      ],
      id: 'rec-phase3',
      maintenanceScheduleId: 'sched-cal',
      status: 'in_progress',
    })
    const schedule: MaintenanceSchedule = {
      assignedTechnician: { id: 'tech-1', name: 'Tecnico 1' },
      equipment: {
        brand: 'Dell',
        id: 'eq-1',
        internalCode: 'EQ-CAL',
        model: 'Latitude',
        type: 'Laptop',
      },
      frequencyMonths: null,
      id: 'sched-cal',
      maintenanceType: 'preventive',
      notes: 'Calendario',
      priority: 'medium',
      scheduledFor: currentMonthDay,
      status: 'scheduled',
    }

    render(
      <MaintenancePage
        canClose
        canCreate
        canManageGroups
        canUpdate
        catalogs={null}
        equipment={[]}
        equipmentGroups={groups}
        filters={{ maintenanceType: 'preventive', page: 1, perPage: 20 }}
        metrics={{
          avgResolutionHours: 3.5,
          completed: 4,
          complianceRate: 80,
          open: 1,
          total: 5,
          totalComponentsCost: 100000,
          totalCost: 220000,
          totalServiceCost: 120000,
        }}
        records={[record]}
        requestConfirmation={vi.fn()}
        schedules={[schedule]}
        status="ready"
        onCancel={vi.fn()}
        onChangeFilters={vi.fn()}
        onChangeScheduleFilters={onChangeScheduleFilters}
        onCreateGroup={vi.fn().mockResolvedValue(undefined)}
        onCreateSchedule={vi.fn()}
        onDeleteEvidence={vi.fn().mockResolvedValue(undefined)}
        onDeleteGroup={vi.fn().mockResolvedValue(undefined)}
        onFinish={vi.fn().mockResolvedValue(undefined)}
        onMarkPending={vi.fn()}
        onReschedule={vi.fn()}
        onScheduleGroup={vi.fn()}
        onStart={vi.fn()}
        onUpdateClosure={vi.fn().mockResolvedValue(undefined)}
        onUpdateExecution={onUpdateExecution}
        onUpdateGroup={vi.fn().mockResolvedValue(undefined)}
        onUpdateReception={vi.fn().mockResolvedValue(undefined)}
        onUploadEvidence={vi.fn().mockResolvedValue(undefined)}
      />
    )

    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText('3.5 h')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exportar CSV' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Imprimir acta / PDF' })).toBeInTheDocument()
    expect(screen.getByText('Sin señal HDMI')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cargar plantilla sugerida' }))
    expect(screen.getByText(/pasta termica/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar ejecucion' }))
    await waitFor(() => {
      expect(onUpdateExecution).toHaveBeenCalledWith(
        'rec-phase3',
        expect.objectContaining({
          checklist: expect.arrayContaining([
            expect.objectContaining({ checked: false }),
          ]),
          componentsCost: 30000,
          cost: 45000,
        })
      )
    })

    fireEvent.click(screen.getByRole('button', { name: /Programacion/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Calendario' }))

    expect(onChangeScheduleFilters).toHaveBeenCalledWith(
      expect.objectContaining({ openOnly: false, perPage: 100 })
    )
    fireEvent.click(screen.getByRole('button', { name: 'EQ-CAL' }))

    await waitFor(() => {
      expect(screen.getByText('Sin señal HDMI')).toBeInTheDocument()
    })
  })
})
