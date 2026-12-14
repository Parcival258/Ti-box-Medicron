import { createCorrectiveMaintenanceFromFailure } from '@/features/inventory/services/equipmentFailureService'
import {
  closeMaintenanceRecord,
  createEquipmentGroup,
  createMaintenanceRecord,
  createMaintenanceSchedule,
  createMaintenanceSchedulesBulk,
  deleteEquipmentGroup,
  deleteMaintenanceAttachment,
  getEquipmentGroups,
  getMaintenanceEquipmentOptions,
  getMaintenanceRecordMetrics,
  getMaintenanceRecords,
  getMaintenanceRecordsPage,
  getMaintenanceSchedulesPage,
  getMaintenanceScheduleSummary,
  updateEquipmentGroup,
  updateMaintenanceClosure,
  updateMaintenanceExecution,
  updateMaintenanceReception,
  uploadMaintenanceAttachment,
} from '../services/maintenanceService'
import type { Equipment } from '@/features/inventory/types/equipmentCore'
import type { PaginationMeta } from '@/shared/types/pagination'
import type {
  CreateMaintenanceSchedulePayload,
  EquipmentGroup,
  EquipmentGroupPayload,
  FinishMaintenanceSchedulePayload,
  MaintenanceFilters,
  MaintenanceRecord,
  MaintenanceRecordMetrics,
  MaintenanceSchedule,
  MaintenanceScheduleFilters,
  MaintenanceScheduleSummary,
  MaintenanceStage,
} from '../types'
import type { ModuleState } from '@/shared/types/ui'

type MaintenanceActionDependencies = {
  refreshDashboard: () => Promise<unknown>
  refreshOperationalData: () => Promise<unknown>
  maintenanceFilters: MaintenanceFilters
  maintenanceScheduleFilters: MaintenanceScheduleFilters
  setEquipmentGroups: (groups: EquipmentGroup[]) => void
  setMaintenanceEquipment: (equipment: Equipment[]) => void
  setMaintenanceMetrics: (metrics: MaintenanceRecordMetrics | null) => void
  setMaintenanceRecords: (records: MaintenanceRecord[]) => void
  setMaintenanceRecordsMeta: (meta: PaginationMeta | null) => void
  setMaintenanceSchedules: (schedules: MaintenanceSchedule[]) => void
  setMaintenanceSchedulesMeta: (meta: PaginationMeta | null) => void
  setMaintenanceScheduleSummary: (summary: MaintenanceScheduleSummary | null) => void
  setMaintenanceStatus: (status: ModuleState) => void
  showSuccess: (message: string, subText?: string) => void
}

export function createMaintenanceActions({
  refreshDashboard,
  refreshOperationalData,
  maintenanceFilters,
  maintenanceScheduleFilters,
  setEquipmentGroups,
  setMaintenanceEquipment,
  setMaintenanceMetrics,
  setMaintenanceRecords,
  setMaintenanceRecordsMeta,
  setMaintenanceSchedules,
  setMaintenanceSchedulesMeta,
  setMaintenanceScheduleSummary,
  setMaintenanceStatus,
  showSuccess,
}: MaintenanceActionDependencies) {
  function refreshMaintenanceSchedules(filters = maintenanceScheduleFilters) {
    setMaintenanceStatus('loading')
    return Promise.all([getMaintenanceSchedulesPage(filters), getMaintenanceScheduleSummary()])
      .then(([response, summary]) => {
        setMaintenanceSchedules(response.data)
        setMaintenanceSchedulesMeta(response.meta)
        setMaintenanceScheduleSummary(summary)
        setMaintenanceStatus('ready')
      })
      .catch(() => setMaintenanceStatus('error'))
  }

  function refreshMaintenanceRecords(filters = maintenanceFilters) {
    setMaintenanceStatus('loading')
    return Promise.all([
      getMaintenanceRecordsPage(filters),
      getMaintenanceRecordMetrics(filters),
      getEquipmentGroups(),
      getMaintenanceEquipmentOptions(),
    ])
      .then(([recordsPage, metrics, groups, equipmentOptions]) => {
        setMaintenanceRecords(recordsPage.data)
        setMaintenanceRecordsMeta(recordsPage.meta)
        setMaintenanceMetrics(metrics)
        setEquipmentGroups(groups)
        setMaintenanceEquipment(equipmentOptions)
        setMaintenanceStatus('ready')
      })
      .catch(() => setMaintenanceStatus('error'))
  }

  async function findMaintenanceRecordByScheduleId(scheduleId: string) {
    const records = await getMaintenanceRecords({ maintenanceScheduleId: scheduleId })
    return records[0] ?? null
  }

  async function handleCreateCorrectiveFromFailure(failureReportId: string) {
    const result = await createCorrectiveMaintenanceFromFailure(failureReportId)
    showSuccess(
      'Mantenimiento correctivo creado',
      'La falla quedo vinculada al proceso de mantenimiento.'
    )
    await refreshOperationalData()
    return result.maintenanceRecord
  }

  function handleScheduleAction(
    action: () => Promise<MaintenanceSchedule>,
    successMessage?: { message: string; subText?: string }
  ) {
    return action()
      .then(async () => {
        await refreshOperationalData()

        if (successMessage) {
          showSuccess(successMessage.message, successMessage.subText)
        }
      })
      .catch(() => setMaintenanceStatus('error'))
  }

  async function handleCreateSchedule(payload: CreateMaintenanceSchedulePayload | CreateMaintenanceSchedulePayload[]) {
    const payloads = Array.isArray(payload) ? payload : [payload]

    if (payloads.length > 1) {
      await createMaintenanceSchedulesBulk(payloads)
    } else if (payloads.length === 1) {
      await createMaintenanceSchedule(payloads[0])
    }

    showSuccess(
      payloads.length > 1 ? 'Mantenimientos programados' : 'Mantenimiento programado',
      payloads.length > 1
        ? `Se programaron ${payloads.length} equipos correctamente.`
        : 'La programacion quedo registrada en el modulo.'
    )
    await refreshOperationalData()
  }

  async function handleFinishSchedule(
    schedule: MaintenanceSchedule,
    payload: FinishMaintenanceSchedulePayload
  ) {
    if (!schedule.equipment?.id) {
      return
    }

    const [existingRecord] = await getMaintenanceRecords({ maintenanceScheduleId: schedule.id })

    if (existingRecord) {
      await closeMaintenanceRecord(existingRecord.id, payload)
    } else {
      await createMaintenanceRecord({
        equipmentId: schedule.equipment.id,
        maintenanceScheduleId: schedule.id,
        maintenanceType: schedule.maintenanceType as 'preventive' | 'corrective',
        priority: schedule.priority,
        currentStage: 'closure',
        closedAt: payload.performedAt,
        scheduledDate: schedule.scheduledFor,
        status: 'completed',
        ...payload,
      })
    }

    showSuccess('Mantenimiento finalizado', 'El registro tecnico quedo asociado al mantenimiento.')
    await refreshOperationalData()
  }

  async function handleUpdateReception(recordId: string, payload: unknown) {
    await updateMaintenanceReception(recordId, payload)
    await Promise.all([refreshMaintenanceRecords(), refreshMaintenanceSchedules(), refreshDashboard()])
    showSuccess('Recepcion guardada', 'Los datos iniciales del equipo fueron actualizados.')
  }

  async function handleUpdateExecution(recordId: string, payload: unknown) {
    await updateMaintenanceExecution(recordId, payload)
    await Promise.all([refreshMaintenanceRecords(), refreshMaintenanceSchedules(), refreshDashboard()])
    showSuccess('Ejecucion guardada', 'Las actividades tecnicas quedaron registradas.')
  }

  async function handleUpdateClosure(recordId: string, payload: unknown) {
    await updateMaintenanceClosure(recordId, payload)
    await refreshOperationalData()
    showSuccess('Mantenimiento cerrado', 'El proceso y la hoja de vida del equipo fueron actualizados.')
  }

  async function handleCreateGroup(payload: EquipmentGroupPayload) {
    await createEquipmentGroup(payload)
    await refreshMaintenanceRecords()
    showSuccess('Grupo creado', 'El grupo de equipos quedo disponible para programacion.')
  }

  async function handleUpdateGroup(groupId: string, payload: EquipmentGroupPayload) {
    await updateEquipmentGroup(groupId, payload)
    await refreshMaintenanceRecords()
    showSuccess('Grupo actualizado', 'Los cambios del grupo fueron guardados.')
  }

  async function handleDeleteGroup(groupId: string) {
    await deleteEquipmentGroup(groupId)
    await refreshMaintenanceRecords()
    showSuccess('Grupo eliminado', 'El grupo fue removido sin afectar los equipos.')
  }

  return {
    createEquipmentGroup: handleCreateGroup,
    deleteEquipmentGroup: handleDeleteGroup,
    findMaintenanceRecordByScheduleId,
    handleCreateCorrectiveFromFailure,
    handleCreateSchedule,
    handleFinishSchedule,
    handleScheduleAction,
    refreshMaintenanceRecords,
    refreshMaintenanceSchedules,
    updateMaintenanceClosure: handleUpdateClosure,
    updateMaintenanceExecution: handleUpdateExecution,
    updateEquipmentGroup: handleUpdateGroup,
    updateMaintenanceReception: handleUpdateReception,
    deleteMaintenanceAttachment,
    uploadMaintenanceAttachment: (
      recordId: string,
      stage: MaintenanceStage,
      file: File
    ) => uploadMaintenanceAttachment(recordId, stage, file),
  }
}
