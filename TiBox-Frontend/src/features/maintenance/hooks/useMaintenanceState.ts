import { useState } from 'react'
import type { Equipment } from '@/features/inventory/types/equipmentCore'
import type { PaginationMeta } from '@/shared/types/pagination'
import type {
  EquipmentGroup,
  MaintenanceFilters,
  MaintenanceRecord,
  MaintenanceRecordMetrics,
  MaintenanceSchedule,
  MaintenanceScheduleCatalogs,
  MaintenanceScheduleFilters,
  MaintenanceScheduleSummary,
} from '../types'
import type { ModuleState } from '@/shared/types/ui'

export const defaultMaintenanceFilters: MaintenanceFilters = {
  maintenanceType: 'preventive',
  page: 1,
  perPage: 20,
}

export const defaultMaintenanceScheduleFilters: MaintenanceScheduleFilters = {
  openOnly: true,
  page: 1,
  perPage: 20,
}

export function useMaintenanceState() {
  const [maintenanceSchedules, setMaintenanceSchedules] = useState<MaintenanceSchedule[]>([])
  const [maintenanceSchedulesMeta, setMaintenanceSchedulesMeta] = useState<PaginationMeta | null>(null)
  const [maintenanceScheduleSummary, setMaintenanceScheduleSummary] =
    useState<MaintenanceScheduleSummary | null>(null)
  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>([])
  const [maintenanceRecordsMeta, setMaintenanceRecordsMeta] = useState<PaginationMeta | null>(null)
  const [maintenanceMetrics, setMaintenanceMetrics] = useState<MaintenanceRecordMetrics | null>(null)
  const [maintenanceEquipment, setMaintenanceEquipment] = useState<Equipment[]>([])
  const [equipmentGroups, setEquipmentGroups] = useState<EquipmentGroup[]>([])
  const [maintenanceFilters, setMaintenanceFilters] = useState<MaintenanceFilters>(
    defaultMaintenanceFilters
  )
  const [maintenanceScheduleFilters, setMaintenanceScheduleFilters] =
    useState<MaintenanceScheduleFilters>(defaultMaintenanceScheduleFilters)
  const [maintenanceCatalogs, setMaintenanceCatalogs] = useState<MaintenanceScheduleCatalogs | null>(null)
  const [maintenanceStatus, setMaintenanceStatus] = useState<ModuleState>('loading')
  const [isScheduleFormOpen, setIsScheduleFormOpen] = useState(false)
  const [scheduleFormGroupId, setScheduleFormGroupId] = useState<string | null>(null)

  return {
    isScheduleFormOpen,
    scheduleFormGroupId,
    maintenanceCatalogs,
    maintenanceEquipment,
    equipmentGroups,
    maintenanceFilters,
    maintenanceMetrics,
    maintenanceRecords,
    maintenanceRecordsMeta,
    maintenanceScheduleFilters,
    maintenanceSchedules,
    maintenanceSchedulesMeta,
    maintenanceScheduleSummary,
    maintenanceStatus,
    setEquipmentGroups,
    setIsScheduleFormOpen,
    setScheduleFormGroupId,
    setMaintenanceCatalogs,
    setMaintenanceEquipment,
    setMaintenanceFilters,
    setMaintenanceMetrics,
    setMaintenanceRecords,
    setMaintenanceRecordsMeta,
    setMaintenanceScheduleFilters,
    setMaintenanceSchedules,
    setMaintenanceSchedulesMeta,
    setMaintenanceScheduleSummary,
    setMaintenanceStatus,
  }
}
