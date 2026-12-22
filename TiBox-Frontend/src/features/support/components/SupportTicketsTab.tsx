import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { AppLoader } from '@/shared/ui/Loaders'
import { formatDateTime } from '@/shared/utils/dateFormat'
import { useState } from 'react'
import { getSupportTicketAudioUrl } from '../services/supportService'
import { hasDistinctSupportTimestamp } from '../utils/supportDateTime'
import type {
  SupportCategory,
  SupportTicket,
  SupportTicketFilters,
  SupportTicketPayload,
  SupportTicketsPage,
} from '../types'
import { SupportTicketDetailModal } from './SupportTicketDetailModal'
import { SupportTicketFormModal } from './SupportTicketFormModal'

type SupportTicketsTabProps = {
  canCreate: boolean
  canManage: boolean
  catalogs: EquipmentCatalogs | null
  categories: SupportCategory[]
  filters: SupportTicketFilters
  loading: boolean
  onChangeFilters: (filters: SupportTicketFilters) => void
  onConfirmDraft: (
    ticketId: string,
    payload: Partial<SupportTicketPayload> & { status: 'resolved' | 'open' }
  ) => Promise<void>
  onDeleteTicket: (ticket: SupportTicket) => void
  onEscalateTicket: (ticket: SupportTicket) => Promise<void>
  onOpenVoiceModal: () => void
  onSaveTicket: (payload: SupportTicketPayload, existingId?: string) => Promise<void>
  ticketsPage: SupportTicketsPage | null
}

const STATUS_BADGES: Record<string, string> = {
  draft: 'border-amber-700 bg-amber-950/40 text-amber-200',
  open: 'border-cyan-700 bg-cyan-950/40 text-cyan-200',
  in_progress: 'border-indigo-700 bg-indigo-950/40 text-indigo-100',
  resolved: 'border-emerald-700 bg-emerald-950/40 text-emerald-200',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Borrador',
  open: 'Abierto',
  in_progress: 'En progreso',
  resolved: 'Resuelto',
}

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Manual',
  voice_pwa: 'Voz PWA',
  telegram_voice: 'Voz Telegram',
  telegram_text: 'Texto Telegram',
}

export function SupportTicketsTab({
  canCreate,
  canManage,
  catalogs,
  categories,
  filters,
  loading,
  onChangeFilters,
  onConfirmDraft,
  onDeleteTicket,
  onEscalateTicket,
  onOpenVoiceModal,
  onSaveTicket,
  ticketsPage,
}: SupportTicketsTabProps) {
  const [editingTicket, setEditingTicket] = useState<SupportTicket | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [detailTicket, setDetailTicket] = useState<SupportTicket | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const tickets = ticketsPage?.data ?? []
  const draftTickets = tickets.filter((t) => t.status === 'draft')

  async function handleQuickConfirm(
    ticket: SupportTicket,
    status: 'resolved' | 'open'
  ) {
    setBusyId(ticket.id)
    try {
      await onConfirmDraft(ticket.id, { status })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            aria-label="Buscar casos de soporte"
            className="w-56 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
            placeholder="Buscar caso, descripción, transcripción..."
            value={filters.search ?? ''}
            onChange={(e) => onChangeFilters({ ...filters, search: e.target.value, page: 1 })}
          />
          <select
            aria-label="Filtrar por estado"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            value={filters.status ?? ''}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                status: e.target.value as SupportTicketFilters['status'],
                page: 1,
              })
            }
          >
            <option value="">Todos los estados</option>
            <option value="draft">Borradores por confirmar</option>
            <option value="open">Abiertos</option>
            <option value="in_progress">En progreso</option>
            <option value="resolved">Resueltos</option>
          </select>
          <select
            aria-label="Filtrar por categoría"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            value={filters.categoryId ?? ''}
            onChange={(e) => onChangeFilters({ ...filters, categoryId: e.target.value, page: 1 })}
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por origen"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
            value={filters.source ?? ''}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                source: e.target.value as SupportTicketFilters['source'],
                page: 1,
              })
            }
          >
            <option value="">Todos los canales</option>
            <option value="voice_pwa">Voz PWA</option>
            <option value="telegram_voice">Voz Telegram</option>
            <option value="telegram_text">Texto Telegram</option>
            <option value="manual">Manual</option>
          </select>
        </div>

        {canCreate && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="rounded-md border border-cyan-600 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              type="button"
              onClick={onOpenVoiceModal}
            >
              🎙️ Nuevo por voz
            </button>
            <button
              className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              type="button"
              onClick={() => {
                setEditingTicket(null)
                setIsFormOpen(true)
              }}
            >
              + Nuevo manual
            </button>
          </div>
        )}
      </div>

      {draftTickets.length > 0 && (
        <section className="rounded-lg border border-amber-800/80 bg-amber-950/20 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-amber-200">
                Bandeja de borradores por voz / Telegram ({draftTickets.length})
              </h3>
              <p className="text-xs text-amber-100/80">
                Revisa rápidamente y confirma en 1 toque para incluirlos en tus informes.
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {draftTickets.map((draft) => (
              <div
                key={draft.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 p-3.5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-cyan-300">
                      #{draft.ticketNumber} · {SOURCE_LABELS[draft.source] ?? draft.source}
                    </span>
                    <span className="text-slate-400">
                      {draft.durationMinutes ? `${draft.durationMinutes} min` : 'Sin duración'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white">{draft.title}</p>
                  <p className="text-xs text-slate-300">
                    {draft.category?.name ?? 'Sin categoría'}
                    {draft.subtype ? ` › ${draft.subtype.name}` : ''}
                    {draft.headquarter ? ` · ${draft.headquarter.name}` : ''}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Soporte: {formatDateTime(draft.occurredAt)}
                    {hasDistinctSupportTimestamp(draft.occurredAt, draft.createdAt)
                      ? ` · Registrado: ${formatDateTime(draft.createdAt)}`
                      : ''}
                  </p>
                  {draft.rawTranscript && (
                    <p className="rounded bg-slate-950/70 p-2 text-[11px] italic text-slate-400">
                      “{draft.rawTranscript}”
                    </p>
                  )}
                  {draft.audioFilePath && (
                    <audio
                      className="mt-1 h-8 w-full"
                      controls
                      src={getSupportTicketAudioUrl(draft.id)}
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2.5">
                  <button
                    className="rounded-md bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    disabled={busyId === draft.id}
                    type="button"
                    onClick={() => void handleQuickConfirm(draft, 'resolved')}
                  >
                    ✅ Confirmar y cerrar
                  </button>
                  <button
                    className="rounded-md border border-cyan-700 px-2.5 py-1.5 text-xs font-medium text-cyan-200 hover:border-cyan-500 disabled:opacity-50"
                    disabled={busyId === draft.id}
                    type="button"
                    onClick={() => void handleQuickConfirm(draft, 'open')}
                  >
                    Guardar abierto
                  </button>
                  <button
                    className="rounded-md border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:border-slate-500"
                    type="button"
                    onClick={() => {
                      setEditingTicket(draft)
                      setIsFormOpen(true)
                    }}
                  >
                    Editar
                  </button>
                  <button
                    className="ml-auto text-xs text-rose-300 hover:text-rose-200"
                    type="button"
                    onClick={() => onDeleteTicket(draft)}
                  >
                    Descartar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading && tickets.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 py-14">
          <AppLoader label="Cargando casos de soporte..." />
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 px-4 py-12 text-center text-sm text-slate-400">
          No hay casos registrados con los filtros seleccionados.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-3">#</th>
                <th className="px-3 py-3">Caso</th>
                <th className="px-3 py-3">Categoría / Subtipo</th>
                <th className="px-3 py-3">Sede / Área</th>
                <th className="px-3 py-3">Técnico</th>
                <th className="px-3 py-3">Tiempo</th>
                <th className="px-3 py-3">Estado</th>
                <th className="px-3 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="app-click-row">
                  <td className="px-3 py-3 font-mono text-slate-400">#{ticket.ticketNumber}</td>
                  <td className="px-3 py-3">
                    <button
                      className="text-left font-medium text-white hover:text-cyan-300"
                      type="button"
                      onClick={() => setDetailTicket(ticket)}
                    >
                      {ticket.title}
                    </button>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Soporte: {formatDateTime(ticket.occurredAt)} ·{' '}
                      {SOURCE_LABELS[ticket.source] ?? ticket.source}
                    </p>
                    {hasDistinctSupportTimestamp(ticket.occurredAt, ticket.createdAt) && (
                      <p className="text-[11px] text-slate-500">
                        Registrado: {formatDateTime(ticket.createdAt)}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    <p>{ticket.category?.name ?? 'Sin categoría'}</p>
                    <p className="text-[11px] text-slate-400">{ticket.subtype?.name ?? 'General'}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    <p>{ticket.headquarter?.name ?? '—'}</p>
                    <p className="text-[11px] text-slate-400">
                      {ticket.location
                        ? [ticket.location.area, ticket.location.office].filter(Boolean).join(' · ')
                        : ''}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-slate-300">{ticket.handler?.name ?? '—'}</td>
                  <td className="px-3 py-3 text-slate-300">
                    {ticket.durationMinutes ? `${ticket.durationMinutes} min` : '—'}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        STATUS_BADGES[ticket.status] ?? 'border-slate-700 text-slate-300'
                      }`}
                    >
                      {STATUS_LABELS[ticket.status] ?? ticket.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        className="text-cyan-300 hover:underline"
                        type="button"
                        onClick={() => setDetailTicket(ticket)}
                      >
                        Ver
                      </button>
                      {canManage && ticket.status !== 'resolved' && ticket.status !== 'discarded' && (
                        <button
                          className="text-emerald-300 hover:underline"
                          disabled={busyId === ticket.id}
                          type="button"
                          onClick={() => void handleQuickConfirm(ticket, 'resolved')}
                        >
                          Cerrar
                        </button>
                      )}
                      {canManage && (
                        <button
                          className="text-slate-300 hover:underline"
                          type="button"
                          onClick={() => {
                            setEditingTicket(ticket)
                            setIsFormOpen(true)
                          }}
                        >
                          Editar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {ticketsPage && ticketsPage.meta.lastPage > 1 && (
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>
            Página {ticketsPage.meta.currentPage} de {ticketsPage.meta.lastPage} (
            {ticketsPage.meta.total} casos)
          </span>
          <div className="flex gap-2">
            <button
              className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40"
              disabled={ticketsPage.meta.currentPage <= 1}
              type="button"
              onClick={() =>
                onChangeFilters({ ...filters, page: ticketsPage.meta.currentPage - 1 })
              }
            >
              Anterior
            </button>
            <button
              className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40"
              disabled={ticketsPage.meta.currentPage >= ticketsPage.meta.lastPage}
              type="button"
              onClick={() =>
                onChangeFilters({ ...filters, page: ticketsPage.meta.currentPage + 1 })
              }
            >
              Siguiente
            </button>
          </div>
        </div>
      )}

      <SupportTicketFormModal
        catalogs={catalogs}
        categories={categories}
        initialTicket={editingTicket}
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={onSaveTicket}
      />

      <SupportTicketDetailModal
        canManage={canManage}
        ticket={detailTicket}
        onClose={() => setDetailTicket(null)}
        onEdit={(ticket) => {
          setEditingTicket(ticket)
          setIsFormOpen(true)
        }}
        onEscalate={async (ticket) => {
          await onEscalateTicket(ticket)
          setDetailTicket(null)
        }}
      />
    </div>
  )
}
