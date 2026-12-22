import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { ErrorNotice } from '@/shared/ui'
import { formatDateTime } from '@/shared/utils/dateFormat'
import { useState, type FormEvent } from 'react'
import {
  dateTimeLocalInputToIso,
  isoToDateTimeLocalInput,
} from '../utils/supportDateTime'
import type {
  SupportCategory,
  SupportTicket,
  SupportTicketPayload,
  SupportTicketPriority,
  SupportTicketStatus,
} from '../types'

type SupportTicketFormModalProps = {
  catalogs: EquipmentCatalogs | null
  categories: SupportCategory[]
  initialTicket?: SupportTicket | null
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: SupportTicketPayload, existingId?: string) => Promise<void>
}

export function SupportTicketFormModal(props: SupportTicketFormModalProps) {
  if (!props.isOpen) return null
  return (
    <SupportTicketFormDialog
      key={props.initialTicket?.id ?? 'new'}
      {...props}
    />
  )
}

function SupportTicketFormDialog({
  catalogs,
  categories,
  initialTicket,
  isOpen,
  onClose,
  onSubmit,
}: SupportTicketFormModalProps) {
  const [title, setTitle] = useState(initialTicket?.title ?? '')
  const [problemSummary, setProblemSummary] = useState(initialTicket?.problemSummary ?? '')
  const [resolutionSummary, setResolutionSummary] = useState(initialTicket?.resolutionSummary ?? '')
  const [categoryId, setCategoryId] = useState(initialTicket?.categoryId ?? '')
  const [subtypeId, setSubtypeId] = useState(initialTicket?.subtypeId ?? '')
  const [priority, setPriority] = useState<SupportTicketPriority>(
    initialTicket?.priority ?? 'medium'
  )
  const [status, setStatus] = useState<SupportTicketStatus>(
    initialTicket ? (initialTicket.status === 'draft' ? 'resolved' : initialTicket.status) : 'resolved'
  )
  const [headquarterId, setHeadquarterId] = useState(initialTicket?.headquarterId ?? '')
  const [locationId, setLocationId] = useState(initialTicket?.locationId ?? '')
  const [requesterName, setRequesterName] = useState(
    initialTicket?.requesterName ?? initialTicket?.requesterUser?.name ?? ''
  )
  const [handledBy, setHandledBy] = useState(initialTicket?.handledBy ?? '')
  const [durationMinutes, setDurationMinutes] = useState(
    initialTicket?.durationMinutes !== null && initialTicket?.durationMinutes !== undefined
      ? String(initialTicket.durationMinutes)
      : ''
  )
  const [occurredAt, setOccurredAt] = useState(
    initialTicket ? isoToDateTimeLocalInput(initialTicket.occurredAt) : ''
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEscapeKey(isOpen && !submitting, onClose)

  const selectedCategory = categories.find((c) => c.id === categoryId)
  const subtypes = selectedCategory?.subtypes ?? []
  const locations = (catalogs?.locations ?? []).filter(
    (loc) => !headquarterId || loc.headquarterId === headquarterId
  )

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await onSubmit(
        {
          title: title.trim(),
          problemSummary: problemSummary.trim(),
          resolutionSummary: resolutionSummary.trim() || null,
          categoryId: categoryId || null,
          subtypeId: subtypeId || null,
          priority,
          status,
          headquarterId: headquarterId || null,
          locationId: locationId || null,
          requesterName: requesterName.trim() || null,
          handledBy: handledBy || null,
          durationMinutes: durationMinutes ? Number(durationMinutes) : null,
          occurredAt: dateTimeLocalInputToIso(occurredAt),
        },
        initialTicket?.id
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible guardar el caso')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="text-base font-semibold text-white">
            {initialTicket ? `Editar caso #${initialTicket.ticketNumber}` : 'Nuevo caso de soporte'}
          </h3>
          <button
            className="rounded-md px-2 py-1 text-sm text-slate-400 hover:text-white"
            disabled={submitting}
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">Título *</label>
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                maxLength={200}
                minLength={3}
                placeholder="Ej. Atasco en impresora térmica de facturación"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Categoría</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value)
                  setSubtypeId('')
                }}
              >
                <option value="">Sin categoría</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Subtipo / Motivo</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                disabled={!categoryId}
                value={subtypeId}
                onChange={(e) => setSubtypeId(e.target.value)}
              >
                <option value="">General / Sin subtipo</option>
                {subtypes.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Estado</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={status}
                onChange={(e) => setStatus(e.target.value as SupportTicketStatus)}
              >
                <option value="resolved">Resuelto</option>
                <option value="open">Abierto</option>
                <option value="in_progress">En progreso</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Prioridad</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={priority}
                onChange={(e) => setPriority(e.target.value as SupportTicketPriority)}
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Sede</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={headquarterId}
                onChange={(e) => {
                  setHeadquarterId(e.target.value)
                  setLocationId('')
                }}
              >
                <option value="">Sin sede</option>
                {(catalogs?.headquarters ?? []).map((hq) => (
                  <option key={hq.id} value={hq.id}>
                    {hq.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Área / Ubicación</label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
              >
                <option value="">Sin área</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {[loc.area, loc.office, loc.floor].filter(Boolean).join(' · ') || loc.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Solicitante</label>
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                placeholder="Ej. Dra. Laura Gómez"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Duración (minutos)
              </label>
              <input
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                max={10080}
                min={0}
                placeholder="15"
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Fecha y hora de realización
              </label>
              <input
                aria-label="Fecha y hora de realización del soporte"
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
              />
              <p className="mt-1 text-[11px] text-slate-400">
                {initialTicket
                  ? `Registrado el ${formatDateTime(initialTicket.createdAt)}. Si se borra, se usará la fecha de registro.`
                  : 'Opcional. Si se deja vacía, se usará la fecha y hora de registro.'}
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Técnico responsable
              </label>
              <select
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                value={handledBy}
                onChange={(e) => setHandledBy(e.target.value)}
              >
                <option value="">Usuario actual</option>
                {(catalogs?.technicians ?? catalogs?.responsibles ?? []).map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Descripción del problema *
              </label>
              <textarea
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                minLength={3}
                required
                rows={3}
                value={problemSummary}
                onChange={(e) => setProblemSummary(e.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Solución aplicada
              </label>
              <textarea
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                rows={2}
                value={resolutionSummary}
                onChange={(e) => setResolutionSummary(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
            <button
              className="rounded-md border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-500"
              disabled={submitting}
              type="button"
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              className="rounded-md bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              disabled={submitting}
              type="submit"
            >
              {submitting ? 'Guardando...' : initialTicket ? 'Guardar cambios' : 'Registrar caso'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
