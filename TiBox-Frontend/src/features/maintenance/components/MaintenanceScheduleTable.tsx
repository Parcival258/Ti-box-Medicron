import { ContextActionButton } from '@/shared/ui/contextActionMenu/ContextActionMenu'
import { AppLoader } from '@/shared/ui/Loaders'
import { formatDate } from '@/shared/utils/dateFormat'
import {
  maintenanceStatusLabel,
  maintenanceTypeLabel,
  priorityLabel,
} from '@/shared/utils/enumLabels'
import type { MaintenanceSchedule } from '../types'
import { scheduleEquipmentName } from '../utils/maintenanceDisplay'

type MaintenanceScheduleTableProps = {
  canClose: boolean
  canManageActions: boolean
  openSchedules: MaintenanceSchedule[]
  status: 'loading' | 'ready' | 'error'
  onFinish: (schedule: MaintenanceSchedule) => void
  onOpenContextMenu: (
    schedule: MaintenanceSchedule,
    position: { x: number; y: number },
  ) => void
  onOpenProcess: (schedule: MaintenanceSchedule) => void
}

export function MaintenanceScheduleTable({
  canClose,
  canManageActions,
  openSchedules,
  status,
  onFinish,
  onOpenContextMenu,
  onOpenProcess,
}: MaintenanceScheduleTableProps) {
  if (status === 'loading') {
    return (
      <div className="px-4 py-16 text-center text-sm text-slate-400">
        <AppLoader label="Cargando mantenimientos..." />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="px-4 py-12 text-center text-sm text-red-200">
        No fue posible cargar los mantenimientos.
      </div>
    )
  }

  if (openSchedules.length === 0) {
    return (
      <div className="px-4 py-12 text-center text-sm text-slate-400">
        No hay mantenimientos para mostrar.
      </div>
    )
  }

  return (
    <>
    <div className="grid gap-3 p-3 md:hidden">
      {openSchedules.map((schedule) => {
        const isTerminal = schedule.status === 'completed' || schedule.status === 'cancelled'

        return (
          <article
            className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"
            key={schedule.id}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-white">{scheduleEquipmentName(schedule)}</p>
                <p className="mt-1 text-xs text-slate-500">{formatDate(schedule.scheduledFor)}</p>
              </div>
              <MaintenanceStatusBadge
                value={schedule.statusLabel ?? maintenanceStatusLabel(schedule.status)}
              />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-slate-500">Tipo</dt>
                <dd className="mt-0.5 text-slate-300">
                  {schedule.maintenanceTypeLabel ?? maintenanceTypeLabel(schedule.maintenanceType)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Prioridad</dt>
                <dd className="mt-0.5 text-slate-300">
                  {schedule.priorityLabel ?? priorityLabel(schedule.priority)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Técnico</dt>
                <dd className="mt-0.5 text-slate-300">
                  {schedule.assignedTechnician?.name ?? 'Sin asignar'}
                </dd>
              </div>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-200 transition hover:border-cyan-400 hover:text-white"
                type="button"
                onClick={() => onOpenProcess(schedule)}
              >
                Abrir proceso
              </button>
              {canClose && !isTerminal && (
                <button
                  className="rounded-md border border-cyan-700 px-3 py-1.5 text-sm font-medium text-cyan-100 transition hover:border-cyan-400"
                  type="button"
                  onClick={() => onFinish(schedule)}
                >
                  Finalizar
                </button>
              )}
              {canManageActions && (
                <ContextActionButton
                  label={`Acciones para ${scheduleEquipmentName(schedule)}`}
                  onOpen={(position) => onOpenContextMenu(schedule, position)}
                />
              )}
            </div>
          </article>
        )
      })}
    </div>
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-slate-950 text-slate-400">
          <tr>
            <th className="px-4 py-3 font-medium">Fecha</th>
            <th className="px-4 py-3 font-medium">Equipo</th>
            <th className="px-4 py-3 font-medium">Tipo</th>
            <th className="px-4 py-3 font-medium">Estado</th>
            <th className="px-4 py-3 font-medium">Prioridad</th>
            <th className="px-4 py-3 font-medium">Técnico</th>
            {canManageActions && (
              <th className="px-3 py-3 text-right font-medium">
                <span className="sr-only">Acciones</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {openSchedules.map((schedule) => (
            <tr
              key={schedule.id}
              className="app-click-row border-t border-slate-800"
              tabIndex={0}
              onClick={() => onOpenProcess(schedule)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onOpenProcess(schedule)
                }
              }}
              onContextMenu={(event) => {
                event.preventDefault()
                onOpenContextMenu(schedule, { x: event.clientX, y: event.clientY })
              }}
            >
              <td className="px-4 py-3 text-white">{formatDate(schedule.scheduledFor)}</td>
              <td className="px-4 py-3 text-slate-300">{scheduleEquipmentName(schedule)}</td>
              <td className="px-4 py-3 text-slate-300">
                {schedule.maintenanceTypeLabel ?? maintenanceTypeLabel(schedule.maintenanceType)}
              </td>
              <td className="px-4 py-3">
                <MaintenanceStatusBadge
                  value={schedule.statusLabel ?? maintenanceStatusLabel(schedule.status)}
                />
              </td>
              <td className="px-4 py-3 text-slate-300">
                {schedule.priorityLabel ?? priorityLabel(schedule.priority)}
              </td>
              <td className="px-4 py-3 text-slate-300">
                {schedule.assignedTechnician?.name ?? 'Sin asignar'}
              </td>
              {canManageActions && (
                <td className="px-3 py-3 text-right">
                  <div className="flex justify-end">
                    <ContextActionButton
                      label={`Acciones para ${scheduleEquipmentName(schedule)}`}
                      onOpen={(position) => onOpenContextMenu(schedule, position)}
                    />
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}

function MaintenanceStatusBadge({ value }: { value: string }) {
  return (
    <span className="inline-flex rounded-md border border-cyan-800 bg-cyan-950/40 px-2 py-1 text-xs font-medium text-cyan-200">
      {value}
    </span>
  )
}
