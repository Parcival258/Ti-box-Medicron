import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { formatDateTime } from '@/shared/utils/dateFormat'
import { useState } from 'react'
import { getSupportTicketAudioUrl } from '../services/supportService'
import type { SupportTicket } from '../types'

type SupportTicketDetailModalProps = {
  canManage: boolean
  onClose: () => void
  onEdit: (ticket: SupportTicket) => void
  onEscalate: (ticket: SupportTicket) => Promise<void>
  ticket: SupportTicket | null
}

export function SupportTicketDetailModal({
  canManage,
  onClose,
  onEdit,
  onEscalate,
  ticket,
}: SupportTicketDetailModalProps) {
  const [escalating, setEscalating] = useState(false)
  useEscapeKey(Boolean(ticket), onClose)

  if (!ticket) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-cyan-300">
              Caso #{ticket.ticketNumber} · {ticket.source}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-white">{ticket.title}</h3>
          </div>
          <button
            className="rounded-md px-2 py-1 text-sm text-slate-400 hover:text-white"
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm">
          <div className="grid gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2 text-xs">
            <div>
              <span className="text-slate-400">Categoría / Subtipo:</span>
              <p className="mt-0.5 font-medium text-white">
                {ticket.category?.name ?? 'Sin categoría'} · {ticket.subtype?.name ?? 'General'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Estado / Prioridad:</span>
              <p className="mt-0.5 font-medium text-white">
                {ticket.status} · {ticket.priority}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Sede / Área:</span>
              <p className="mt-0.5 font-medium text-white">
                {ticket.headquarter?.name ?? 'Sin sede'}
                {ticket.location
                  ? ` · ${[ticket.location.area, ticket.location.office].filter(Boolean).join(' / ')}`
                  : ''}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Técnico / Duración:</span>
              <p className="mt-0.5 font-medium text-white">
                {ticket.handler?.name ?? 'Sin asignar'} ·{' '}
                {ticket.durationMinutes ? `${ticket.durationMinutes} min` : 'No registrada'}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Fecha y hora del soporte:</span>
              <p className="mt-0.5 font-medium text-cyan-200">
                {formatDateTime(ticket.occurredAt)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Fecha de registro:</span>
              <p className="mt-0.5 font-medium text-white">
                {formatDateTime(ticket.createdAt)}
              </p>
            </div>
            {ticket.resolvedAt && (
              <div>
                <span className="text-slate-400">Fecha de cierre:</span>
                <p className="mt-0.5 font-medium text-emerald-200">
                  {formatDateTime(ticket.resolvedAt)}
                </p>
              </div>
            )}
            {ticket.equipment && (
              <div className="sm:col-span-2">
                <span className="text-slate-400">Equipo vinculado:</span>
                <p className="mt-0.5 font-medium text-cyan-300">
                  {ticket.equipment.internalCode} · {ticket.equipment.type}{' '}
                  {ticket.equipment.brand ?? ''} {ticket.equipment.model ?? ''}
                </p>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Problema reportado
            </h4>
            <p className="mt-1 whitespace-pre-line text-slate-200">{ticket.problemSummary}</p>
          </div>

          {ticket.resolutionSummary && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Solución aplicada
              </h4>
              <p className="mt-1 whitespace-pre-line text-emerald-200">{ticket.resolutionSummary}</p>
            </div>
          )}

          {ticket.rawTranscript && (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-cyan-300">
                  Transcripción original de voz
                </h4>
                {ticket.aiProvider && (
                  <span className="text-[11px] text-slate-400">
                    Motor: {ticket.aiProvider}
                    {ticket.aiConfidence ? ` (${Math.round(ticket.aiConfidence * 100)}%)` : ''}
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs italic text-slate-300">“{ticket.rawTranscript}”</p>
            </div>
          )}

          {ticket.audioFilePath && (
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
              <p className="mb-2 text-xs font-medium text-slate-300">Nota de voz adjunta</p>
              <audio className="w-full" controls src={getSupportTicketAudioUrl(ticket.id)} />
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-800 pt-3">
          {canManage && ticket.equipmentId && !ticket.failureReportId && (
            <button
              className="rounded-md border border-amber-700 bg-amber-950/40 px-3 py-1.5 text-xs font-medium text-amber-200 hover:border-amber-500 disabled:opacity-50"
              disabled={escalating}
              type="button"
              onClick={async () => {
                setEscalating(true)
                try {
                  await onEscalate(ticket)
                } finally {
                  setEscalating(false)
                }
              }}
            >
              {escalating ? 'Escalando...' : 'Escalar a reporte de falla'}
            </button>
          )}
          {canManage && (
            <button
              className="rounded-md border border-cyan-600 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-950/40"
              type="button"
              onClick={() => {
                onClose()
                onEdit(ticket)
              }}
            >
              Editar caso
            </button>
          )}
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300"
            type="button"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  )
}
