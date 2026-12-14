import type { MaintenanceSchedule } from '../types'

type MaintenanceScheduleCalendarProps = {
  currentMonth: Date
  onChangeMonth: (month: Date) => void
  onOpenProcess: (schedule: MaintenanceSchedule) => void
  schedules: MaintenanceSchedule[]
}

const WEEK_DAYS = ['Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab', 'Dom']

function statusToneClasses(status: string) {
  if (status === 'overdue') {
    return 'border-red-700/80 bg-red-950/60 text-red-100 hover:border-red-400'
  }

  if (status === 'in_progress') {
    return 'border-cyan-700/80 bg-cyan-950/60 text-cyan-100 hover:border-cyan-400'
  }

  if (status === 'completed') {
    return 'border-emerald-700/80 bg-emerald-950/60 text-emerald-100 hover:border-emerald-400'
  }

  if (status === 'cancelled') {
    return 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
  }

  return 'border-amber-700/80 bg-amber-950/50 text-amber-100 hover:border-amber-400'
}

function toIsoDate(year: number, monthIndex: number, day: number) {
  const mm = String(monthIndex + 1).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${year}-${mm}-${dd}`
}

export function MaintenanceScheduleCalendar({
  currentMonth,
  onChangeMonth,
  onOpenProcess,
  schedules,
}: MaintenanceScheduleCalendarProps) {
  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7
  const todayIso = new Date().toISOString().slice(0, 10)

  const schedulesByDay = new Map<string, MaintenanceSchedule[]>()

  for (const schedule of schedules) {
    const key = schedule.scheduledFor?.slice(0, 10)
    if (!key) continue
    const list = schedulesByDay.get(key) ?? []
    list.push(schedule)
    schedulesByDay.set(key, list)
  }

  const monthLabel = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(firstDay)

  const cells: Array<{ day: number | null; iso: string | null }> = [
    ...Array.from({ length: leadingEmptyDays }, () => ({ day: null, iso: null })),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = index + 1
      return { day, iso: toIsoDate(year, month, day) }
    }),
  ]

  while (cells.length % 7 !== 0) {
    cells.push({ day: null, iso: null })
  }

  return (
    <div className="p-4">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="text-base font-semibold capitalize text-white">{monthLabel}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={() => onChangeMonth(new Date(year, month - 1, 1))}
          >
            Mes anterior
          </button>
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500 hover:text-white"
            type="button"
            onClick={() => {
              const now = new Date()
              onChangeMonth(new Date(now.getFullYear(), now.getMonth(), 1))
            }}
          >
            Hoy
          </button>
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={() => onChangeMonth(new Date(year, month + 1, 1))}
          >
            Mes siguiente
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-3 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Programado / Pendiente
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> En proceso
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" /> Vencido
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Finalizado
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[700px] overflow-hidden rounded-lg border border-slate-800">
          <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950 text-center text-xs font-medium text-slate-400">
            {WEEK_DAYS.map((dayName) => (
              <div className="px-2 py-2" key={dayName}>
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 bg-slate-950/60">
            {cells.map((cell, index) => {
              if (!cell.day || !cell.iso) {
                return (
                  <div
                    className="min-h-24 border-b border-r border-slate-800/80 bg-slate-950/30 p-2 last:border-r-0"
                    key={`empty-${index}`}
                  />
                )
              }

              const daySchedules = schedulesByDay.get(cell.iso) ?? []
              const isToday = cell.iso === todayIso

              return (
                <div
                  className={`min-h-24 border-b border-r border-slate-800/80 p-2 ${
                    isToday ? 'bg-cyan-950/20' : ''
                  }`}
                  key={cell.iso}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold ${
                        isToday ? 'text-cyan-300' : 'text-slate-400'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {daySchedules.length > 0 && (
                      <span className="text-[10px] text-slate-500">{daySchedules.length}</span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {daySchedules.map((schedule) => (
                      <button
                        className={`block w-full truncate rounded border px-1.5 py-1 text-left text-[11px] transition ${statusToneClasses(
                          schedule.status
                        )}`}
                        key={schedule.id}
                        title={`${schedule.equipment?.internalCode ?? 'Equipo'} — ${schedule.assignedTechnician?.name ?? 'Sin tecnico'}`}
                        type="button"
                        onClick={() => onOpenProcess(schedule)}
                      >
                        {schedule.equipment?.internalCode ?? 'Equipo'}
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
