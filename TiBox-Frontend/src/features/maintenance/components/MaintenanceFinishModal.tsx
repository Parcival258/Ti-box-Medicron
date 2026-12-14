import { useId, useState, type FormEvent } from 'react'
import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import { formatDate } from '@/shared/utils/dateFormat'
import type { FinishMaintenanceSchedulePayload, MaintenanceSchedule } from '../types'
import { scheduleEquipmentName } from '../utils/maintenanceDisplay'
import {
  createFinishMaintenanceForm,
  finishMaintenanceFormToPayload,
  type FinishMaintenanceFormState,
} from '../utils/finishMaintenanceFormState'
import { addMonthsToIsoDate } from '../utils/maintenanceProcessUtils'
import { MaintenanceInput, MaintenanceTextarea } from './MaintenanceFieldControls'

type MaintenanceFinishModalProps = {
  onClose: () => void
  onSubmit: (payload: FinishMaintenanceSchedulePayload) => Promise<void>
  schedule: MaintenanceSchedule | null
}

export function MaintenanceFinishModal({
  onClose,
  onSubmit,
  schedule,
}: MaintenanceFinishModalProps) {
  useEscapeKey(Boolean(schedule), onClose)

  if (!schedule) {
    return null
  }

  return (
    <MaintenanceFinishModalContent
      key={schedule.id}
      schedule={schedule}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}

function MaintenanceFinishModalContent({
  onClose,
  onSubmit,
  schedule,
}: {
  onClose: () => void
  onSubmit: (payload: FinishMaintenanceSchedulePayload) => Promise<void>
  schedule: MaintenanceSchedule
}) {
  const titleId = useId()
  const [form, setForm] = useState<FinishMaintenanceFormState>(() =>
    createFinishMaintenanceForm(schedule)
  )
  const [hasEditedNextDate, setHasEditedNextDate] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const frequencyMonths = schedule.frequencyMonths ?? null

  function setField<Key extends keyof FinishMaintenanceFormState>(
    key: Key,
    value: FinishMaintenanceFormState[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await onSubmit(finishMaintenanceFormToPayload(form, schedule))
    } catch (error) {
      setErrorMessage(formatApiError(error, 'No fue posible finalizar el mantenimiento.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <form
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        onSubmit={handleSubmit}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-cyan-300">Finalizar mantenimiento</p>
            <h3 className="mt-1 text-lg font-semibold text-white" id={titleId}>{scheduleEquipmentName(schedule)}</h3>
            <p className="mt-1 text-sm text-slate-400">
              {schedule.assignedTechnician?.name ?? 'Sin técnico asignado'} / {formatDate(schedule.scheduledFor)}
            </p>
          </div>
          <button
            className="rounded-md border border-slate-700 px-2.5 py-1 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>

        {errorMessage && (
          <p className="mt-4 rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200">
            {errorMessage}
          </p>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <MaintenanceInput
            label="Fecha realizada"
            type="date"
            value={form.performedAt}
            onChange={(value) =>
              setForm((current) => ({
                ...current,
                performedAt: value,
                nextMaintenanceAt:
                  !hasEditedNextDate && frequencyMonths && value
                    ? addMonthsToIsoDate(value, frequencyMonths)
                    : current.nextMaintenanceAt,
              }))
            }
          />
          <MaintenanceInput
            label="Costo"
            type="number"
            value={form.cost}
            onChange={(value) => setField('cost', value)}
          />
        </div>
        <div className="mt-4 grid gap-4">
          <MaintenanceTextarea
            label="Descripción"
            minHeightClassName="min-h-24"
            value={form.description}
            onChange={(value) => setField('description', value)}
          />
          <MaintenanceTextarea
            label="Diagnóstico"
            minHeightClassName="min-h-24"
            value={form.diagnosis}
            onChange={(value) => setField('diagnosis', value)}
          />
          <MaintenanceTextarea
            label="Acciones realizadas"
            minHeightClassName="min-h-24"
            value={form.actionsTaken}
            onChange={(value) => setField('actionsTaken', value)}
          />
          <MaintenanceTextarea
            label="Partes reemplazadas"
            minHeightClassName="min-h-24"
            value={form.partsReplaced}
            onChange={(value) => setField('partsReplaced', value)}
          />
          <MaintenanceInput
            label="Próximo mantenimiento"
            min={form.performedAt || undefined}
            type="date"
            value={form.nextMaintenanceAt}
            onChange={(value) => {
              setHasEditedNextDate(true)
              setField('nextMaintenanceAt', value)
            }}
          />
          <label className="flex items-start gap-2 rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-300">
            <input
              checked={form.scheduleNextMaintenance && Boolean(form.nextMaintenanceAt)}
              className="mt-1 h-4 w-4 accent-cyan-500"
              disabled={!form.nextMaintenanceAt}
              type="checkbox"
              onChange={(event) => setField('scheduleNextMaintenance', event.target.checked)}
            />
            <span>
              <span className="block font-medium text-slate-200">
                Programar automaticamente el proximo mantenimiento en la agenda
              </span>
              {frequencyMonths ? (
                <span className="text-xs text-slate-500">
                  Frecuencia configurada: cada {frequencyMonths} {frequencyMonths === 1 ? 'mes' : 'meses'}.
                </span>
              ) : (
                <span className="text-xs text-slate-500">
                  Opcional: define la fecha para crear el siguiente mantenimiento programado.
                </span>
              )}
            </span>
          </label>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
            type="button"
            onClick={onClose}
          >
            Cancelar
          </button>
          <button
            className="rounded-md border border-cyan-700 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSubmitting || !form.diagnosis || !form.actionsTaken}
            type="submit"
          >
            {isSubmitting ? 'Guardando...' : 'Finalizar'}
          </button>
        </div>
      </form>
    </div>
  )
}
