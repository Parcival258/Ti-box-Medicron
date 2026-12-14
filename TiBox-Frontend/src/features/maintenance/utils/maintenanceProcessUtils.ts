import type { Equipment } from '@/features/inventory/types/equipmentCore'
import { formatDate } from '@/shared/utils/dateFormat'
import { maintenanceStatusLabel, priorityLabel } from '@/shared/utils/enumLabels'
import type {
  EquipmentGroup,
  MaintenanceChecklistItem,
  MaintenanceFilters,
  MaintenanceHistoryItem,
  MaintenanceRecord,
  MaintenanceStage,
} from '../types'

export type StagePayload = Partial<{
  actionsTaken: string
  checklist: MaintenanceChecklistItem[]
  closedAt: string
  componentsCost: number
  componentsUsed: string
  cost: number
  description: string
  diagnosis: string
  finalDestination: string
  finalEquipmentState: string
  initialEquipmentState: string
  nextMaintenanceAt: string
  partsReplaced: string
  performedAt: string
  receptionObservations: string
  receivedAt: string
  receivedByName: string
  receivedSignatureImage: string
  scheduleNextMaintenance: boolean
  softwareWork: string
  technicalObservations: string
}>

export type ProcessMetrics = {
  closed: number
  execution: number
  notStarted: number
  reception: number
}

export const MAINTENANCE_STAGES: Array<{ key: MaintenanceStage; label: string }> = [
  { key: 'reception', label: 'Recepcion' },
  { key: 'execution', label: 'Ejecucion' },
  { key: 'closure', label: 'Cierre' },
]

export const FINAL_DESTINATION_OPTIONS = [
  { label: 'Entregado', value: 'entregado' },
  { label: 'Almacenado', value: 'almacenado' },
  { label: 'Pendiente de entrega', value: 'pendiente_entrega' },
  { label: 'Retirado', value: 'retirado' },
]

export function cleanMaintenanceFilters(filters: MaintenanceFilters): MaintenanceFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== '')
  ) as MaintenanceFilters
}

export function latestRecordByEquipment(records: MaintenanceRecord[]) {
  const byEquipment = new Map<string, MaintenanceRecord>()

  records.forEach((record) => {
    const key = record.equipment?.id ?? record.id
    const current = byEquipment.get(key)

    if (!current || compareRecordPriority(record, current) > 0) {
      byEquipment.set(key, record)
    }
  })

  return records.filter((record) => byEquipment.get(record.equipment?.id ?? record.id)?.id === record.id)
}

export function compareRecordPriority(candidate: MaintenanceRecord, current: MaintenanceRecord) {
  const statusDifference = recordStatusPriority(candidate) - recordStatusPriority(current)

  if (statusDifference !== 0) {
    return statusDifference
  }

  return recordDateValue(candidate) - recordDateValue(current)
}

export function recordStatusPriority(record: MaintenanceRecord) {
  if (['pending', 'in_progress', 'scheduled', 'rescheduled', 'overdue'].includes(record.status)) {
    return 2
  }

  if (record.status === 'completed') {
    return 1
  }

  return 0
}

export function recordDateValue(record: MaintenanceRecord) {
  return (
    new Date(record.scheduledDate ?? record.closedAt ?? record.performedAt ?? record.receivedAt ?? '').getTime() || 0
  )
}

export function getProcessMetrics(records: MaintenanceRecord[]): ProcessMetrics {
  return records.reduce<ProcessMetrics>(
    (metrics, record) => {
      if (record.status === 'completed') {
        metrics.closed += 1
        return metrics
      }

      if (record.currentStage === 'reception') {
        metrics.reception += 1
        return metrics
      }

      if (record.currentStage === 'execution' || record.currentStage === 'closure') {
        metrics.execution += 1
        return metrics
      }

      if (record.status !== 'cancelled') {
        metrics.notStarted += 1
      }

      return metrics
    },
    { closed: 0, execution: 0, notStarted: 0, reception: 0 }
  )
}

export function completedStageCount(record: MaintenanceRecord) {
  if (record.status === 'completed') {
    return 3
  }

  if (record.currentStage === 'execution') {
    return 2
  }

  if (record.currentStage === 'reception') {
    return 1
  }

  return 0
}

export function currentStageLabel(record: MaintenanceRecord) {
  if (record.status === 'completed') {
    return 'Cierre completo'
  }

  if (record.currentStage === 'closure') {
    return 'Cierre'
  }

  if (record.currentStage === 'execution') {
    return 'Ejecucion'
  }

  if (record.currentStage === 'reception') {
    return 'Recepcion'
  }

  return 'Sin iniciar'
}

export function processNextAction(record: MaintenanceRecord) {
  if (record.status === 'completed') {
    return 'Proceso cerrado. Puedes consultar evidencias e historial.'
  }

  if (record.status === 'cancelled') {
    return 'Proceso cancelado.'
  }

  if (record.currentStage === 'execution') {
    return 'Siguiente paso: revisar cierre y entrega del equipo.'
  }

  if (record.currentStage === 'reception') {
    return 'Siguiente paso: registrar actividades de ejecucion.'
  }

  return 'Siguiente paso: registrar recepcion del equipo.'
}

export function stageLabel(stage: MaintenanceStage) {
  return MAINTENANCE_STAGES.find((item) => item.key === stage)?.label ?? 'Etapa'
}

export function stageWorkSummary(stage: MaintenanceStage) {
  if (stage === 'reception') {
    return 'Datos de entrada, estado inicial y observaciones de recepcion.'
  }

  if (stage === 'execution') {
    return 'Actividades realizadas, diagnostico, materiales y trabajo tecnico.'
  }

  return 'Estado final, entrega, destino y proximo mantenimiento.'
}

export function historyActionLabel(action: string) {
  const labels: Record<string, string> = {
    'maintenance_record.closure_updated': 'Cierre actualizado',
    'maintenance_record.created': 'Mantenimiento creado',
    'maintenance_record.execution_updated': 'Ejecucion actualizada',
    'maintenance_record.reception_updated': 'Recepcion actualizada',
    'maintenance_record.updated': 'Mantenimiento actualizado',
    'maintenance_schedule.cancelled': 'Programacion cancelada',
    'maintenance_schedule.created': 'Programacion creada',
    'maintenance_schedule.finished': 'Programacion finalizada',
    'maintenance_schedule.marked_pending': 'Marcado pendiente',
    'maintenance_schedule.rescheduled': 'Programacion reprogramada',
    'maintenance_schedule.started': 'Mantenimiento iniciado',
    'maintenance_schedule.updated': 'Programacion actualizada',
    'maintenance_record_attachment.deleted': 'Evidencia eliminada',
    'maintenance_record_attachment.uploaded': 'Evidencia adjuntada',
  }

  return labels[action] ?? action
}

export type HistoryFieldChange = {
  field: string
  from: string | null
  label: string
  to: string | null
}

const historyFieldLabels: Record<string, string> = {
  actionsTaken: 'Acciones realizadas',
  closedAt: 'Fecha de cierre',
  componentsCost: 'Costo componentes',
  componentsUsed: 'Componentes utilizados',
  cost: 'Costo',
  currentStage: 'Etapa',
  description: 'Descripcion',
  diagnosis: 'Diagnostico',
  fileName: 'Archivo',
  finalDestination: 'Destino final',
  finalEquipmentState: 'Estado final',
  initialEquipmentState: 'Estado inicial',
  maintenanceStage: 'Etapa evidencia',
  nextMaintenanceAt: 'Proximo mantenimiento',
  notes: 'Notas',
  partsReplaced: 'Partes reemplazadas',
  performedAt: 'Fecha ejecucion',
  priority: 'Prioridad',
  receivedAt: 'Fecha recepcion',
  receivedByName: 'Recibido por',
  receptionObservations: 'Obs. recepcion',
  scheduledDate: 'Fecha programada',
  scheduledFor: 'Fecha programada',
  softwareWork: 'Software',
  status: 'Estado',
  technicalObservations: 'Obs. tecnicas',
}

const historyDateFields = new Set([
  'closedAt',
  'nextMaintenanceAt',
  'performedAt',
  'receivedAt',
  'scheduledDate',
  'scheduledFor',
])

const finalDestinationLabels: Record<string, string> = {
  almacenado: 'Almacenado',
  entregado: 'Entregado',
  pendiente_entrega: 'Pendiente de entrega',
  retirado: 'Retirado',
}

function formatHistoryFieldValue(field: string, value: unknown): string | null {
  if (value === undefined || value === null || value === '') {
    return null
  }

  const raw = String(value)

  if (field === 'status') {
    return maintenanceStatusLabel(raw)
  }

  if (field === 'priority') {
    return priorityLabel(raw)
  }

  if (field === 'currentStage' || field === 'maintenanceStage') {
    return raw === 'reception' || raw === 'execution' || raw === 'closure'
      ? stageLabel(raw)
      : raw
  }

  if (field === 'finalDestination') {
    return finalDestinationLabels[raw] ?? raw
  }

  if (historyDateFields.has(field)) {
    return formatDate(raw, raw)
  }

  return raw
}

export function buildHistoryChanges(item: MaintenanceHistoryItem): HistoryFieldChange[] {
  const oldValues = item.oldValues ?? {}
  const newValues = item.newValues ?? {}
  const changes: HistoryFieldChange[] = []

  for (const [field, label] of Object.entries(historyFieldLabels)) {
    const rawFrom = oldValues[field]
    const rawTo = newValues[field]
    const from = formatHistoryFieldValue(field, rawFrom)
    const to = formatHistoryFieldValue(field, rawTo)

    if (item.oldValues) {
      if (from === to) {
        continue
      }

      if (from !== null || to !== null) {
        changes.push({ field, from, label, to })
      }
    } else if (to !== null) {
      changes.push({ field, from: null, label, to })
    }
  }

  return changes
}

export function addMonthsToIsoDate(isoDate: string, months: number): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/)

  if (!match || !Number.isFinite(months) || months <= 0) {
    return ''
  }

  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const day = Number(match[3])
  const target = new Date(year, monthIndex + months, 1)
  const daysInTargetMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, daysInTargetMonth))

  const yyyy = target.getFullYear()
  const mm = String(target.getMonth() + 1).padStart(2, '0')
  const dd = String(target.getDate()).padStart(2, '0')

  return `${yyyy}-${mm}-${dd}`
}

export function groupProgress(group: EquipmentGroup, records: MaintenanceRecord[]) {
  if (group.progress) {
    return {
      percent: group.progress.percent,
      total: group.progress.total,
    }
  }

  const equipmentIds = new Set(group.equipment.map((item) => item.id))
  const groupRecords = records.filter(
    (record) => record.equipment?.id && equipmentIds.has(record.equipment.id)
  )
  const currentGroupRecords = latestRecordByEquipment(groupRecords)
  const completedEquipment = new Set(
    currentGroupRecords
      .filter((record) => record.status === 'completed')
      .map((record) => record.equipment?.id)
      .filter(Boolean)
  )
  const total = group.equipment.length
  const percent = total > 0 ? Math.round((completedEquipment.size / total) * 100) : 0

  return { percent, total }
}

export function isoDateValue(value: string | null | undefined) {
  return value ? value.slice(0, 10) : ''
}

export function todayDateInput() {
  return new Date().toISOString().slice(0, 10)
}

export function equipmentLocationLabel(item: Equipment) {
  return (
    [item.headquarter?.name, item.location?.floor, item.location?.area, item.location?.office]
      .filter(Boolean)
      .join(' / ') || 'Sin ubicacion'
  )
}

export function equipmentSearchText(item: Equipment) {
  return [
    item.internalCode,
    item.serial,
    item.assetTag,
    item.type,
    item.brand,
    item.model,
    equipmentLocationLabel(item),
    item.currentResponsible?.name,
    item.secondaryResponsible?.name,
  ]
    .filter(Boolean)
    .join(' ')
}

export function matchesHeadquarter(item: Equipment, headquarter: string) {
  return !headquarter || item.headquarter?.name === headquarter
}

export function matchesLocationPart(value: string | null | undefined, filter: string) {
  return !filter || value === filter
}

export function uniqueEquipmentValues(
  equipment: Equipment[],
  getValue: (item: Equipment) => string | null | undefined
) {
  return Array.from(
    new Set(equipment.map(getValue).filter((value): value is string => Boolean(value)))
  ).sort((first, second) => first.localeCompare(second))
}
