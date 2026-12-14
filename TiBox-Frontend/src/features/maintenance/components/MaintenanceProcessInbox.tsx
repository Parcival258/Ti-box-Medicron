import { useEffect, useState } from 'react'
import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import type { PaginationMeta } from '@/shared/types/pagination'
import { DateInput } from '@/shared/ui/DateInput'
import { AppLoader } from '@/shared/ui/Loaders'
import type { ModuleState } from '@/shared/types/ui'
import { formatDate } from '@/shared/utils/dateFormat'
import { maintenanceStatusLabel, maintenanceTypeLabel } from '@/shared/utils/enumLabels'
import type { EquipmentGroup, MaintenanceFilters, MaintenanceRecord } from '../types'
import {
  completedStageCount,
  currentStageLabel,
  MAINTENANCE_STAGES,
  processNextAction,
  type ProcessMetrics,
} from '../utils/maintenanceProcessUtils'
import { MaintenanceSelect } from './MaintenanceFieldControls'
import { MaintenancePagination } from './MaintenancePagination'

type MaintenanceProcessInboxProps = {
  activeType: 'preventive' | 'corrective'
  catalogs: EquipmentCatalogs | null
  equipmentGroups: EquipmentGroup[]
  filters: MaintenanceFilters
  meta: PaginationMeta | null
  metrics: ProcessMetrics
  onChangeFilters: (filters: MaintenanceFilters) => void
  onChangeType: (type: 'preventive' | 'corrective') => void
  onClearFilters: () => void
  onPageChange: (page: number) => void
  onSelect: (recordId: string) => void
  records: MaintenanceRecord[]
  selectedRecordId: string | null
  status: ModuleState
}

export function MaintenanceProcessInbox({
  activeType,
  catalogs,
  equipmentGroups,
  filters,
  meta,
  metrics,
  onChangeFilters,
  onChangeType,
  onClearFilters,
  onPageChange,
  onSelect,
  records,
  selectedRecordId,
  status,
}: MaintenanceProcessInboxProps) {
  const [searchText, setSearchText] = useState(filters.search ?? '')

  useEffect(() => {
    const normalized = searchText.trim()
    const current = (filters.search ?? '').trim()

    if (normalized === current) {
      return
    }

    const timer = window.setTimeout(() => {
      onChangeFilters({ search: normalized || undefined })
    }, 300)

    return () => window.clearTimeout(timer)
  }, [filters.search, onChangeFilters, searchText])

  const technicians = catalogs?.technicians?.length
    ? catalogs.technicians
    : (catalogs?.responsibles ?? [])
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.headquarterId ||
      filters.equipmentGroupId ||
      filters.status ||
      filters.performedBy ||
      filters.priority ||
      filters.currentStage ||
      filters.scheduledFrom ||
      filters.scheduledTo
  )

  return (
    <section className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">Bandeja de procesos</h3>
            <p className="mt-1 text-sm text-slate-400">
              {meta?.total ?? records.length} {maintenanceTypeLabel(activeType).toLowerCase()}s visibles
            </p>
          </div>
          <span className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300">
            {meta?.total ?? records.length}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <ProcessMetric label="Sin iniciar" value={metrics.notStarted} />
          <ProcessMetric label="Recepcion" value={metrics.reception} />
          <ProcessMetric label="Ejecucion" value={metrics.execution} />
          <ProcessMetric label="Cerrados" value={metrics.closed} />
        </div>
      </div>

      <div className="border-b border-slate-800 p-4">
        <div className="grid grid-cols-2 gap-2">
          {(['preventive', 'corrective'] as const).map((type) => (
            <button
              className={`rounded-md border px-3 py-2 text-sm transition ${
                activeType === type
                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-100'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
              key={type}
              type="button"
              onClick={() => onChangeType(type)}
            >
              {type === 'preventive' ? 'Preventivos' : 'Correctivos'}
            </button>
          ))}
        </div>

        <label className="mt-3 block text-sm">
          <span className="text-slate-500">Buscar proceso</span>
          <input
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
            placeholder="Codigo, serial, tecnico o descripcion"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
        </label>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <MaintenanceSelect
            label="Sede"
            value={filters.headquarterId ?? ''}
            options={(catalogs?.headquarters ?? []).map((headquarter) => ({
              label: headquarter.name,
              value: headquarter.id,
            }))}
            onChange={(headquarterId) => onChangeFilters({ headquarterId })}
          />
          <MaintenanceSelect
            label="Grupo"
            value={filters.equipmentGroupId ?? ''}
            options={equipmentGroups.map((group) => ({ label: group.name, value: group.id }))}
            onChange={(equipmentGroupId) => onChangeFilters({ equipmentGroupId })}
          />
          <MaintenanceSelect
            label="Estado"
            value={filters.status ?? ''}
            options={[
              { label: 'Programado', value: 'scheduled' },
              { label: 'Pendiente', value: 'pending' },
              { label: 'En proceso', value: 'in_progress' },
              { label: 'Reprogramado', value: 'rescheduled' },
              { label: 'Vencido', value: 'overdue' },
              { label: 'Finalizado', value: 'completed' },
              { label: 'Cancelado', value: 'cancelled' },
            ]}
            onChange={(state) => onChangeFilters({ status: state })}
          />
          <MaintenanceSelect
            label="Tecnico"
            value={filters.performedBy ?? ''}
            options={technicians.map((tech) => ({ label: tech.name, value: tech.id }))}
            onChange={(performedBy) => onChangeFilters({ performedBy })}
          />
          <MaintenanceSelect
            label="Prioridad"
            value={filters.priority ?? ''}
            options={[
              { label: 'Baja', value: 'low' },
              { label: 'Media', value: 'medium' },
              { label: 'Alta', value: 'high' },
              { label: 'Critica', value: 'critical' },
            ]}
            onChange={(priority) => onChangeFilters({ priority })}
          />
          <MaintenanceSelect
            label="Etapa"
            value={filters.currentStage ?? ''}
            options={[
              { label: 'Recepcion', value: 'reception' },
              { label: 'Ejecucion', value: 'execution' },
              { label: 'Cierre', value: 'closure' },
            ]}
            onChange={(currentStage) => onChangeFilters({ currentStage })}
          />
          <DateInput
            label="Desde"
            value={filters.scheduledFrom ?? ''}
            onChange={(scheduledFrom) => onChangeFilters({ scheduledFrom })}
          />
          <DateInput
            label="Hasta"
            value={filters.scheduledTo ?? ''}
            onChange={(scheduledTo) => onChangeFilters({ scheduledTo })}
          />
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex justify-end">
            <button
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white"
              type="button"
              onClick={() => {
                setSearchText('')
                onClearFilters()
              }}
            >
              Limpiar filtros
            </button>
          </div>
        )}
      </div>

      <div className="max-h-[720px] overflow-y-auto p-3">
        <MaintenanceRecordList
          records={records}
          selectedRecordId={selectedRecordId}
          status={status}
          onSelect={onSelect}
        />
      </div>

      <MaintenancePagination meta={meta} onPageChange={onPageChange} />
    </section>
  )
}

function ProcessMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2">
      <p className="text-[11px] uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-100">{value}</p>
    </div>
  )
}

function MaintenanceRecordList({
  onSelect,
  records,
  selectedRecordId,
  status,
}: {
  onSelect: (recordId: string) => void
  records: MaintenanceRecord[]
  selectedRecordId: string | null
  status: ModuleState
}) {
  if (status === 'loading') {
    return (
      <div className="p-4">
        <AppLoader label="Cargando mantenimientos..." />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="rounded-md border border-red-900 bg-red-950/30 px-3 py-4 text-sm text-red-200">
        No fue posible cargar los procesos.
      </div>
    )
  }

  return (
    <div>
      <div className="pb-3">
        <h4 className="text-sm font-semibold text-white">Procesos filtrados</h4>
        <p className="mt-1 text-xs text-slate-500">
          Recepcion, ejecucion, cierre y evidencias por equipo.
        </p>
      </div>
      <div className="space-y-2">
        {records.map((record) => {
          const completed = completedStageCount(record)

          return (
            <button
              className={`block w-full rounded-md border p-3 text-left transition ${
                record.id === selectedRecordId
                  ? 'border-cyan-500 bg-cyan-500/10'
                  : 'border-slate-800 bg-slate-950 hover:border-slate-600'
              }`}
              key={record.id}
              type="button"
              onClick={() => onSelect(record.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-100">
                    {record.equipment?.internalCode ?? 'Equipo sin codigo'}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {record.equipment?.type ?? 'Equipo'} / {record.equipment?.headquarter?.name ?? 'Sin sede'}
                  </p>
                </div>
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">
                  {maintenanceStatusLabel(record.status)}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <ProcessFact label="Etapa" value={currentStageLabel(record)} />
                <ProcessFact label="Tipo" value={maintenanceTypeLabel(record.maintenanceType)} />
                <ProcessFact label="Programado" value={formatDate(record.scheduledDate)} />
                <ProcessFact
                  label={record.status === 'completed' ? 'Cierre' : 'Recepcion'}
                  value={formatDate(record.closedAt ?? record.receivedAt)}
                />
              </div>
              <div className="mt-3">
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all"
                    style={{ width: `${(completed / MAINTENANCE_STAGES.length) * 100}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">{processNextAction(record)}</p>
              </div>
            </button>
          )
        })}
        {records.length === 0 && (
          <p className="rounded-md border border-slate-800 bg-slate-950 px-3 py-4 text-sm text-slate-500">
            Sin mantenimientos para mostrar.
          </p>
        )}
      </div>
    </div>
  )
}

function ProcessFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1.5">
      <p className="text-[11px] uppercase text-slate-600">{label}</p>
      <p className="truncate text-xs text-slate-300">{value}</p>
    </div>
  )
}
