import { useId, useState, type FormEvent } from 'react'
import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { DateInput } from '@/shared/ui/DateInput'
import type { MaintenanceSchedule } from '../types'
import { scheduleEquipmentName } from '../utils/maintenanceDisplay'

type MaintenanceRescheduleModalProps = {
  onClose: () => void
  onSubmit: (scheduleId: string, scheduledFor: string) => void
  schedule: MaintenanceSchedule | null
}

export function MaintenanceRescheduleModal({
  onClose,
  onSubmit,
  schedule,
}: MaintenanceRescheduleModalProps) {
  useEscapeKey(Boolean(schedule), onClose)

  if (!schedule) {
    return null
  }

  return (
    <MaintenanceRescheduleModalContent
      key={schedule.id}
      schedule={schedule}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}

function MaintenanceRescheduleModalContent({
  onClose,
  onSubmit,
  schedule,
}: {
  onClose: () => void
  onSubmit: (scheduleId: string, scheduledFor: string) => void
  schedule: MaintenanceSchedule
}) {
  const titleId = useId()
  const [scheduledFor, setScheduledFor] = useState(() => schedule.scheduledFor.slice(0, 10))
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!scheduledFor) {
      setError('Selecciona una fecha válida.')
      return
    }

    onSubmit(schedule.id, scheduledFor)
    onClose()
  }

  return (
    <div
      aria-labelledby={titleId}
      aria-modal="true"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 px-4 py-6"
      role="dialog"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <form
        className="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        onSubmit={handleSubmit}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-cyan-300">Reprogramar mantenimiento</p>
            <h3 className="mt-1 text-lg font-semibold text-white" id={titleId}>
              {scheduleEquipmentName(schedule)}
            </h3>
          </div>
          <button
            className="rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <DateInput
            label="Nueva fecha programada"
            required
            value={scheduledFor}
            onChange={(value) => {
              setScheduledFor(value)
              if (error) setError('')
            }}
          />
          {error && (
            <p className="rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="rounded-md border border-cyan-700 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-400 hover:text-white"
            type="submit"
          >
            Guardar fecha
          </button>
        </div>
      </form>
    </div>
  )
}
