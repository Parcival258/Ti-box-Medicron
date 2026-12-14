import { useState, type FormEvent, type ReactNode } from 'react'
import { SignaturePad } from '@/shared/ui/SignaturePad'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import type { MaintenanceChecklistItem, MaintenanceRecord } from '../types'
import { getChecklistTemplateForEquipment } from '../utils/maintenanceChecklists'
import {
  addMonthsToIsoDate,
  FINAL_DESTINATION_OPTIONS,
  isoDateValue,
  todayDateInput,
  type StagePayload,
} from '../utils/maintenanceProcessUtils'
import {
  MaintenanceFieldGroup,
  MaintenanceInput,
  MaintenanceSelect,
  MaintenanceTextarea,
} from './MaintenanceFieldControls'

export function ReceptionStageForm({
  disabled,
  onSubmit,
  record,
}: {
  disabled: boolean
  onSubmit: (payload: StagePayload) => Promise<void>
  record: MaintenanceRecord
}) {
  const [form, setForm] = useState({
    description: record.description ?? '',
    initialEquipmentState: record.initialEquipmentState ?? '',
    receptionObservations: record.receptionObservations ?? '',
    receivedAt: isoDateValue(record.receivedAt) || todayDateInput(),
  })

  return (
    <StageForm disabled={disabled} onSubmit={() => onSubmit(form)} submitLabel="Guardar recepcion">
      <MaintenanceFieldGroup title="Recepcion">
        <MaintenanceInput
          disabled={disabled}
          label="Fecha real de recepcion"
          type="date"
          value={form.receivedAt}
          onChange={(receivedAt) => setForm({ ...form, receivedAt })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Estado inicial del equipo"
          value={form.initialEquipmentState}
          onChange={(initialEquipmentState) => setForm({ ...form, initialEquipmentState })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Observaciones"
          value={form.receptionObservations}
          onChange={(receptionObservations) => setForm({ ...form, receptionObservations })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Descripcion general"
          value={form.description}
          onChange={(description) => setForm({ ...form, description })}
        />
      </MaintenanceFieldGroup>
    </StageForm>
  )
}

export function ExecutionStageForm({
  disabled,
  onSubmit,
  record,
}: {
  disabled: boolean
  onSubmit: (payload: StagePayload) => Promise<void>
  record: MaintenanceRecord
}) {
  const [form, setForm] = useState({
    actionsTaken: record.actionsTaken ?? '',
    checklist: (record.checklist ?? []) as MaintenanceChecklistItem[],
    componentsCost: record.componentsCost ?? '',
    componentsUsed: record.componentsUsed ?? record.partsReplaced ?? '',
    cost: record.cost ?? '',
    diagnosis: record.diagnosis ?? '',
    softwareWork: record.softwareWork ?? '',
    technicalObservations: record.technicalObservations ?? '',
  })
  const [newChecklistLabel, setNewChecklistLabel] = useState('')

  const totalCost = (Number(form.componentsCost) || 0) + (Number(form.cost) || 0)
  const completedCount = form.checklist.filter((item) => item.checked).length

  function loadTemplate() {
    const template = getChecklistTemplateForEquipment(record.equipment?.type)
    setForm((current) => {
      const existingLabels = new Set(current.checklist.map((item) => item.label.toLowerCase()))
      const additions = template.filter(
        (item) => !existingLabels.has(item.label.toLowerCase())
      )
      return {
        ...current,
        checklist: [...current.checklist, ...additions],
      }
    })
  }

  function addChecklistItem() {
    const label = newChecklistLabel.trim()
    if (!label) return

    setForm((current) => ({
      ...current,
      checklist: [
        ...current.checklist,
        {
          checked: false,
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          label,
        },
      ],
    }))
    setNewChecklistLabel('')
  }

  function toggleChecklistItem(id: string) {
    setForm((current) => ({
      ...current,
      checklist: current.checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }))
  }

  function removeChecklistItem(id: string) {
    setForm((current) => ({
      ...current,
      checklist: current.checklist.filter((item) => item.id !== id),
    }))
  }

  return (
    <StageForm
      disabled={disabled}
      onSubmit={() =>
        onSubmit({
          actionsTaken: form.actionsTaken,
          checklist: form.checklist,
          componentsCost: form.componentsCost ? Number(form.componentsCost) : undefined,
          componentsUsed: form.componentsUsed,
          cost: form.cost ? Number(form.cost) : undefined,
          diagnosis: form.diagnosis,
          partsReplaced: form.componentsUsed,
          softwareWork: form.softwareWork,
          technicalObservations: form.technicalObservations,
        })
      }
      submitLabel="Guardar ejecucion"
    >
      <MaintenanceFieldGroup title="Ejecucion del mantenimiento">
        <MaintenanceTextarea
          disabled={disabled}
          label="Actividades realizadas"
          value={form.actionsTaken}
          onChange={(actionsTaken) => setForm({ ...form, actionsTaken })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Observaciones tecnicas"
          value={form.technicalObservations}
          onChange={(technicalObservations) => setForm({ ...form, technicalObservations })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Componentes y materiales utilizados"
          value={form.componentsUsed}
          onChange={(componentsUsed) => setForm({ ...form, componentsUsed })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <MaintenanceInput
            disabled={disabled}
            label="Costo de componentes / repuestos"
            min="0"
            type="number"
            value={String(form.componentsCost)}
            onChange={(componentsCost) => setForm({ ...form, componentsCost })}
          />
          <MaintenanceInput
            disabled={disabled}
            label="Costo de mano de obra / servicio"
            min="0"
            type="number"
            value={String(form.cost)}
            onChange={(cost) => setForm({ ...form, cost })}
          />
        </div>
        <div className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm">
          <span className="text-slate-400">Costo total estimado</span>
          <span className="font-semibold text-cyan-200">
            {new Intl.NumberFormat('es-CO', {
              currency: 'COP',
              maximumFractionDigits: 0,
              style: 'currency',
            }).format(totalCost)}
          </span>
        </div>
        <MaintenanceTextarea
          disabled={disabled}
          label="Software instalado o configurado"
          value={form.softwareWork}
          onChange={(softwareWork) => setForm({ ...form, softwareWork })}
        />
        <MaintenanceTextarea
          disabled={disabled}
          label="Diagnostico"
          value={form.diagnosis}
          onChange={(diagnosis) => setForm({ ...form, diagnosis })}
        />
      </MaintenanceFieldGroup>

      <section className="space-y-3 rounded-lg border border-slate-800 bg-slate-950 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">Checklist tecnico</h4>
            <p className="text-xs text-slate-500">
              {completedCount} / {form.checklist.length} completados
            </p>
          </div>
          {!disabled && (
            <button
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500"
              type="button"
              onClick={loadTemplate}
            >
              Cargar plantilla sugerida
            </button>
          )}
        </div>

        <div className="space-y-2">
          {form.checklist.map((item) => (
            <div
              className="flex items-center justify-between gap-2 rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm"
              key={item.id}
            >
              <label className="flex flex-1 cursor-pointer items-center gap-2 text-slate-200">
                <input
                  checked={item.checked}
                  className="h-4 w-4 accent-cyan-500"
                  disabled={disabled}
                  type="checkbox"
                  onChange={() => toggleChecklistItem(item.id)}
                />
                <span className={item.checked ? 'text-slate-400 line-through' : ''}>
                  {item.label}
                </span>
              </label>
              {!disabled && (
                <button
                  className="text-xs text-slate-500 transition hover:text-red-300"
                  type="button"
                  onClick={() => removeChecklistItem(item.id)}
                >
                  Quitar
                </button>
              )}
            </div>
          ))}
          {form.checklist.length === 0 && (
            <p className="text-xs text-slate-500">
              Sin puntos registrados. Puedes cargar una plantilla sugerida o agregar puntos manuales.
            </p>
          )}
        </div>

        {!disabled && (
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-cyan-500"
              placeholder="Nuevo punto de verificacion"
              type="text"
              value={newChecklistLabel}
              onChange={(event) => setNewChecklistLabel(event.target.value)}
            />
            <button
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500"
              type="button"
              onClick={addChecklistItem}
            >
              Agregar punto
            </button>
          </div>
        )}
      </section>
    </StageForm>
  )
}

export function ClosureStageForm({
  disabled,
  onSubmit,
  record,
}: {
  disabled: boolean
  onSubmit: (payload: StagePayload) => Promise<void>
  record: MaintenanceRecord
}) {
  const frequencyMonths = record.maintenanceSchedule?.frequencyMonths ?? null
  const initialClosedAt = isoDateValue(record.closedAt ?? record.performedAt) || todayDateInput()
  const suggestedNextDate =
    isoDateValue(record.nextMaintenanceAt) ||
    (frequencyMonths ? addMonthsToIsoDate(initialClosedAt, frequencyMonths) : '')

  const [form, setForm] = useState({
    closedAt: initialClosedAt,
    finalDestination: record.finalDestination ?? '',
    finalEquipmentState: record.finalEquipmentState ?? '',
    nextMaintenanceAt: suggestedNextDate,
    receivedByName: record.receivedByName ?? '',
    receivedSignatureImage: record.receivedSignatureImage ?? '',
    scheduleNextMaintenance: Boolean(frequencyMonths) && record.finalDestination !== 'retirado',
  })
  const [hasEditedNextDate, setHasEditedNextDate] = useState(Boolean(record.nextMaintenanceAt))
  const minReceivedAt = isoDateValue(record.receivedAt) || undefined
  const isRetired = form.finalDestination === 'retirado'

  return (
    <StageForm
      disabled={disabled}
      onSubmit={() =>
        onSubmit({
          closedAt: form.closedAt,
          finalDestination: form.finalDestination,
          finalEquipmentState: form.finalEquipmentState,
          nextMaintenanceAt: isRetired ? undefined : form.nextMaintenanceAt || undefined,
          performedAt: form.closedAt,
          receivedByName: form.receivedByName,
          receivedSignatureImage: form.receivedSignatureImage || undefined,
          scheduleNextMaintenance:
            !isRetired && Boolean(form.nextMaintenanceAt) && form.scheduleNextMaintenance,
        })
      }
      submitLabel="Cerrar mantenimiento"
    >
      <MaintenanceFieldGroup title="Cierre">
        <MaintenanceTextarea
          disabled={disabled}
          label="Estado final del equipo"
          value={form.finalEquipmentState}
          onChange={(finalEquipmentState) => setForm({ ...form, finalEquipmentState })}
        />
        <MaintenanceInput
          disabled={disabled}
          label="Persona que recibe"
          value={form.receivedByName}
          onChange={(receivedByName) => setForm({ ...form, receivedByName })}
        />
        {disabled ? (
          form.receivedSignatureImage ? (
            <div className="rounded-md border border-slate-800 bg-slate-950 p-3">
              <p className="text-xs text-slate-500">Firma registrada</p>
              <img
                alt="Firma de recibido"
                className="mt-2 max-h-28 rounded border border-slate-800 bg-slate-900"
                src={form.receivedSignatureImage}
              />
            </div>
          ) : null
        ) : (
          <SignaturePad
            label="Firma de quien recibe"
            value={form.receivedSignatureImage}
            onChange={(receivedSignatureImage) =>
              setForm((current) => ({ ...current, receivedSignatureImage }))
            }
          />
        )}
        <MaintenanceSelect
          disabled={disabled}
          label="Destino final"
          value={form.finalDestination}
          options={FINAL_DESTINATION_OPTIONS}
          onChange={(finalDestination) =>
            setForm((current) => ({
              ...current,
              finalDestination,
              scheduleNextMaintenance:
                finalDestination === 'retirado' ? false : current.scheduleNextMaintenance,
            }))
          }
        />
        <MaintenanceInput
          disabled={disabled}
          label="Fecha real de cierre"
          min={minReceivedAt}
          type="date"
          value={form.closedAt}
          onChange={(closedAt) =>
            setForm((current) => ({
              ...current,
              closedAt,
              nextMaintenanceAt:
                !hasEditedNextDate && frequencyMonths && closedAt
                  ? addMonthsToIsoDate(closedAt, frequencyMonths)
                  : current.nextMaintenanceAt,
            }))
          }
        />
        <MaintenanceInput
          disabled={disabled || isRetired}
          label="Proximo mantenimiento"
          min={form.closedAt || undefined}
          type="date"
          value={isRetired ? '' : form.nextMaintenanceAt}
          onChange={(nextMaintenanceAt) => {
            setHasEditedNextDate(true)
            setForm((current) => ({ ...current, nextMaintenanceAt }))
          }}
        />
        {!isRetired && (
          <label className="flex items-start gap-2 rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-300">
            <input
              checked={form.scheduleNextMaintenance && Boolean(form.nextMaintenanceAt)}
              className="mt-1 h-4 w-4 accent-cyan-500"
              disabled={disabled || !form.nextMaintenanceAt}
              type="checkbox"
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  scheduleNextMaintenance: event.target.checked,
                }))
              }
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
                  Selecciona una fecha de proximo mantenimiento para crear la siguiente cita.
                </span>
              )}
            </span>
          </label>
        )}
      </MaintenanceFieldGroup>
    </StageForm>
  )
}

function StageForm({
  children,
  disabled,
  onSubmit,
  submitLabel,
}: {
  children: ReactNode
  disabled: boolean
  onSubmit: () => Promise<void>
  submitLabel: string
}) {
  const [state, setState] = useState<'idle' | 'saving' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (disabled) {
      return
    }

    setState('saving')
    setErrorMessage(null)

    try {
      await onSubmit()
      setState('idle')
    } catch (error) {
      setState('error')
      setErrorMessage(formatApiError(error, 'No fue posible guardar esta etapa.'))
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <fieldset className="space-y-4" disabled={disabled}>
        {children}
      </fieldset>
      {state === 'error' && (
        <p className="rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200">
          {errorMessage ?? 'No fue posible guardar esta etapa.'}
        </p>
      )}
      {!disabled && (
        <button
          className="rounded-md border border-cyan-700 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={state === 'saving'}
          type="submit"
        >
          {state === 'saving' ? 'Guardando...' : submitLabel}
        </button>
      )}
    </form>
  )
}
