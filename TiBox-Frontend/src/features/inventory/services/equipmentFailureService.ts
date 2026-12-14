import { patchJson, postJson } from '@/shared/services/api'
import type { MaintenanceRecord } from '@/features/maintenance/types'
import type { CreateFailureReportPayload, FailureReport } from '../types/equipmentFailures'

export function createFailureReport(payload: CreateFailureReportPayload) {
  return postJson<FailureReport>('/api/v1/failure-reports', payload)
}

export function resolveFailureReport(failureReportId: string) {
  return patchJson<FailureReport>(`/api/v1/failure-reports/${failureReportId}/close`, {
    status: 'resolved',
  })
}

export function createCorrectiveMaintenanceFromFailure(failureReportId: string) {
  return postJson<{ failureReport: FailureReport; maintenanceRecord: MaintenanceRecord }>(
    `/api/v1/failure-reports/${failureReportId}/maintenance`,
    {}
  )
}
