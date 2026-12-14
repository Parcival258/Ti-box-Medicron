import type { FinishMaintenanceSchedulePayload, MaintenanceSchedule } from '../types'
import { todayIsoDate } from './maintenanceDisplay'
import { addMonthsToIsoDate } from './maintenanceProcessUtils'

export type FinishMaintenanceFormState = {
  actionsTaken: string
  cost: string
  description: string
  diagnosis: string
  nextMaintenanceAt: string
  partsReplaced: string
  performedAt: string
  scheduleNextMaintenance: boolean
}

export function createFinishMaintenanceForm(schedule?: MaintenanceSchedule): FinishMaintenanceFormState {
  const performedAt = todayIsoDate()
  const frequencyMonths = schedule?.frequencyMonths ?? null
  const nextMaintenanceAt = frequencyMonths ? addMonthsToIsoDate(performedAt, frequencyMonths) : ''

  return {
    actionsTaken: '',
    cost: '',
    description: '',
    diagnosis: '',
    nextMaintenanceAt,
    partsReplaced: '',
    performedAt,
    scheduleNextMaintenance: Boolean(frequencyMonths),
  }
}

export function finishMaintenanceFormToPayload(
  form: FinishMaintenanceFormState,
  schedule: MaintenanceSchedule,
): FinishMaintenanceSchedulePayload {
  return {
    actionsTaken: form.actionsTaken || undefined,
    cost: form.cost ? Number(form.cost) : undefined,
    description: form.description || undefined,
    diagnosis: form.diagnosis || undefined,
    nextMaintenanceAt: form.nextMaintenanceAt || undefined,
    partsReplaced: form.partsReplaced || undefined,
    performedAt: form.performedAt || undefined,
    performedBy: schedule.assignedTechnician?.id,
    scheduleNextMaintenance: Boolean(form.nextMaintenanceAt) && form.scheduleNextMaintenance,
  }
}
