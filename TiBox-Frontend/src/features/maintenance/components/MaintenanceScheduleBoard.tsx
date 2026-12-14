import { useEffect, useState } from 'react'
import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import type { PaginationMeta } from '@/shared/types/pagination'
import { DateInput } from '@/shared/ui/DateInput'
import {
  ContextActionMenu,
  type ContextMenuAction,
  type ContextMenuState,
} from '@/shared/ui/contextActionMenu/ContextActionMenu'
import type {
  FinishMaintenanceSchedulePayload,
  MaintenanceSchedule,
  MaintenanceScheduleFilters,
  MaintenanceScheduleSummary,
} from '../types'
import { MaintenanceSelect } from './MaintenanceFieldControls'
import { MaintenanceFinishModal } from './MaintenanceFinishModal'
import { MaintenancePagination } from './MaintenancePagination'
import { MaintenanceRescheduleModal } from './MaintenanceRescheduleModal'
import { MaintenanceScheduleCalendar } from './MaintenanceScheduleCalendar'
import { MaintenanceScheduleHeader } from './MaintenanceScheduleHeader'
import { MaintenanceScheduleTable } from './MaintenanceScheduleTable'

type MaintenanceScheduleBoardProps = {
  canClose: boolean
  canCreate: boolean
  canUpdate: boolean
  catalogs: EquipmentCatalogs | null
  filters: MaintenanceScheduleFilters
  meta: PaginationMeta | null
  schedules: MaintenanceSchedule[]
  status: 'loading' | 'ready' | 'error'
  summary: MaintenanceScheduleSummary | null
  onCancel: (scheduleId: string) => void
  onChangeFilters: (filters: MaintenanceScheduleFilters) => void
  onCreateSchedule: () => void
  onFinish: (
    schedule: MaintenanceSchedule,
    payload: FinishMaintenanceSchedulePayload
  ) => Promise<void>
  onMarkPending: (scheduleId: string) => void
  onOpenProcess: (schedule: MaintenanceSchedule) => void
  onReschedule: (scheduleId: string, scheduledFor: string) => void
  onStart: (scheduleId: string) => void
}

export function MaintenanceScheduleBoard({
  canClose,
  canCreate,
  canUpdate,
  catalogs,
  filters,
  meta,
  onCancel,
  onChangeFilters,
  onCreateSchedule,
  onFinish,
  onMarkPending,
  onOpenProcess,
  onReschedule,
  onStart,
  schedules,
  status,
  summary,
}: MaintenanceScheduleBoardProps) {
  const [scheduleToFinish, setScheduleToFinish] = useState<MaintenanceSchedule | null>(null)
  const [scheduleToReschedule, setScheduleToReschedule] = useState<MaintenanceSchedule | null>(null)
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null)
  const [viewMode, setViewMode] = useState<'table' | 'calendar'>('table')
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [searchText, setSearchText] = useState(filters.search ?? '')

  useEffect(() => {
    const normalized = searchText.trim()
    const current = (filters.search ?? '').trim()

    if (normalized === current) {
      return
    }

    const timer = window.setTimeout(() => {
      onChangeFilters({ ...filters, search: normalized || undefined, page: 1 })
    }, 300)

    return () => window.clearTimeout(timer)
  }, [filters, onChangeFilters, searchText])

  const openSchedules = schedules.filter((schedule) =>
    ['scheduled', 'pending', 'in_progress', 'rescheduled', 'overdue'].includes(schedule.status)
  )
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowKey = tomorrow.toISOString().slice(0, 10)
  const tomorrowCount = openSchedules.filter((schedule) =>
    schedule.scheduledFor?.startsWith(tomorrowKey)
  ).length

  const technicians = catalogs?.technicians?.length
    ? catalogs.technicians
    : (catalogs?.responsibles ?? [])
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.maintenanceType ||
      filters.status ||
      filters.priority ||
      filters.assignedTechnicianId ||
      filters.scheduledFrom ||
      filters.scheduledTo ||
      filters.openOnly === false
  )

  function updateFilter(changes: Partial<MaintenanceScheduleFilters>) {
    onChangeFilters({
      ...filters,
      ...changes,
      page: 1,
    })
  }

  function applyCalendarMonth(month: Date) {
    const year = month.getFullYear()
    const monthIndex = month.getMonth()
    const firstIso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`
    const lastDay = new Date(year, monthIndex + 1, 0).getDate()
    const lastIso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`

    setCalendarMonth(month)
    onChangeFilters({
      ...filters,
      openOnly: false,
      page: 1,
      perPage: 100,
      scheduledFrom: firstIso,
      scheduledTo: lastIso,
    })
  }

  function switchViewMode(nextMode: 'table' | 'calendar') {
    setViewMode(nextMode)

    if (nextMode === 'calendar') {
      applyCalendarMonth(calendarMonth)
      return
    }

    onChangeFilters({
      ...filters,
      openOnly: filters.status ? false : true,
      page: 1,
      perPage: 20,
      scheduledFrom: undefined,
      scheduledTo: undefined,
    })
  }

  function openContextMenu(
    schedule: MaintenanceSchedule,
    position: { x: number; y: number },
  ) {
    const isTerminal = schedule.status === 'completed' || schedule.status === 'cancelled'
    const actions: ContextMenuAction[] = [
      {
        icon: 'eye',
        label: 'Abrir proceso',
        onSelect: () => onOpenProcess(schedule),
      },
    ]

    if (!isTerminal && canUpdate) {
      if (schedule.status !== 'in_progress' && schedule.status !== 'pending') {
        actions.push({
          icon: 'check',
          label: 'Marcar pendiente',
          onSelect: () => onMarkPending(schedule.id),
          separatorBefore: true,
        })
      }

      if (schedule.status !== 'in_progress') {
        actions.push({
          icon: 'play',
          label: 'Iniciar',
          onSelect: () => onStart(schedule.id),
          separatorBefore: schedule.status === 'pending',
        })
      }

      actions.push({
        icon: 'calendar',
        label: 'Reprogramar',
        onSelect: () => setScheduleToReschedule(schedule),
        separatorBefore: schedule.status === 'in_progress',
      })
    }

    if (!isTerminal && canClose) {
      actions.push({
        icon: 'settings',
        label: 'Finalizar',
        onSelect: () => setScheduleToFinish(schedule),
        separatorBefore: true,
        tone: 'success',
      })
    }

    if (!isTerminal && canUpdate) {
      actions.push({
        icon: 'trash',
        label: 'Cancelar',
        onSelect: () => onCancel(schedule.id),
        separatorBefore: !canClose,
        tone: 'danger',
      })
    }

    setContextMenu({
      x: position.x,
      y: position.y,
      actions,
    })
  }

  const displayedSchedules =
    filters.status || filters.openOnly === false ? schedules : openSchedules

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900">
      <MaintenanceScheduleHeader
        canCreate={canCreate}
        openSchedules={openSchedules}
        schedules={schedules}
        summary={summary}
        tomorrowCount={tomorrowCount}
        onCreateSchedule={onCreateSchedule}
      />

      <div className="border-b border-slate-800 px-4 py-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Vista de agenda
          </p>
          <div className="inline-flex rounded-md border border-slate-700 bg-slate-950 p-0.5 text-xs">
            <button
              className={`rounded px-3 py-1 transition ${
                viewMode === 'table'
                  ? 'bg-cyan-500/20 text-cyan-100'
                  : 'text-slate-400 hover:text-white'
              }`}
              type="button"
              onClick={() => switchViewMode('table')}
            >
              Tabla
            </button>
            <button
              className={`rounded px-3 py-1 transition ${
                viewMode === 'calendar'
                  ? 'bg-cyan-500/20 text-cyan-100'
                  : 'text-slate-400 hover:text-white'
              }`}
              type="button"
              onClick={() => switchViewMode('calendar')}
            >
              Calendario
            </button>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm">
            <span className="text-slate-500">Buscar en agenda</span>
            <input
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
              placeholder="Codigo, serial, tecnico o nota"
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </label>
          <MaintenanceSelect
            label="Tipo"
            value={filters.maintenanceType ?? ''}
            options={[
              { label: 'Preventivo', value: 'preventive' },
              { label: 'Correctivo', value: 'corrective' },
            ]}
            onChange={(maintenanceType) =>
              updateFilter({ maintenanceType: maintenanceType || undefined })
            }
          />
          <MaintenanceSelect
            label="Estado"
            value={
              filters.status
                ? filters.status
                : filters.openOnly === false
                  ? '__all__'
                  : ''
            }
            options={[
              { label: 'Todos los estados', value: '__all__' },
              { label: 'Programado', value: 'scheduled' },
              { label: 'Pendiente', value: 'pending' },
              { label: 'En proceso', value: 'in_progress' },
              { label: 'Reprogramado', value: 'rescheduled' },
              { label: 'Vencido', value: 'overdue' },
              { label: 'Finalizado', value: 'completed' },
              { label: 'Cancelado', value: 'cancelled' },
            ]}
            onChange={(value) => {
              if (value === '__all__') {
                updateFilter({ openOnly: false, status: undefined })
                return
              }

              if (!value) {
                updateFilter({ openOnly: true, status: undefined })
                return
              }

              updateFilter({ openOnly: false, status: value })
            }}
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
            onChange={(priority) => updateFilter({ priority: priority || undefined })}
          />
          <MaintenanceSelect
            label="Tecnico"
            value={filters.assignedTechnicianId ?? ''}
            options={technicians.map((tech) => ({ label: tech.name, value: tech.id }))}
            onChange={(assignedTechnicianId) =>
              updateFilter({ assignedTechnicianId: assignedTechnicianId || undefined })
            }
          />
          <DateInput
            label="Desde"
            value={filters.scheduledFrom ?? ''}
            onChange={(scheduledFrom) =>
              updateFilter({ scheduledFrom: scheduledFrom || undefined })
            }
          />
          <DateInput
            label="Hasta"
            value={filters.scheduledTo ?? ''}
            onChange={(scheduledTo) =>
              updateFilter({ scheduledTo: scheduledTo || undefined })
            }
          />
          {hasActiveFilters && (
            <div className="flex items-end">
              <button
                className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
                type="button"
                onClick={() => {
                  setSearchText('')
                  onChangeFilters({ openOnly: true, page: 1, perPage: filters.perPage ?? 20 })
                }}
              >
                Limpiar filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <MaintenanceScheduleCalendar
          currentMonth={calendarMonth}
          schedules={schedules}
          onChangeMonth={applyCalendarMonth}
          onOpenProcess={onOpenProcess}
        />
      ) : (
        <>
          <MaintenanceScheduleTable
            canClose={canClose}
            canManageActions
            openSchedules={displayedSchedules}
            status={status}
            onFinish={setScheduleToFinish}
            onOpenContextMenu={openContextMenu}
            onOpenProcess={onOpenProcess}
          />

          <MaintenancePagination
            meta={meta}
            onPageChange={(page) => onChangeFilters({ ...filters, page })}
          />
        </>
      )}

      <ContextActionMenu menu={contextMenu} onClose={() => setContextMenu(null)} />
      <MaintenanceRescheduleModal
        schedule={scheduleToReschedule}
        onClose={() => setScheduleToReschedule(null)}
        onSubmit={onReschedule}
      />
      <MaintenanceFinishModal
        schedule={scheduleToFinish}
        onClose={() => setScheduleToFinish(null)}
        onSubmit={async (payload) => {
          if (!scheduleToFinish) {
            return
          }

          await onFinish(scheduleToFinish, payload)
          setScheduleToFinish(null)
        }}
      />
    </section>
  )
}
