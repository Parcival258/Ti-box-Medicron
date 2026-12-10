import { useEffect, useState, type FormEvent } from 'react'
import { AppLoader } from '@/shared/ui/Loaders'
import type { PaginationMeta } from '@/shared/types/pagination'
import { formatDateTime } from '@/shared/utils/dateFormat'
import {
  getAuditLogs,
  type AuditLogFilters,
  type AuditLogItem,
} from '../services/auditLogsService'

export function AuditLogsPage() {
  const [entries, setEntries] = useState<AuditLogItem[]>([])
  const [meta, setMeta] = useState<PaginationMeta | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState<AuditLogFilters>({ page: 1, perPage: 30 })

  useEffect(() => {
    let active = true

    getAuditLogs(filters)
      .then((response) => {
        if (!active) return
        setEntries(response.data)
        setMeta(response.meta)
        setStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [filters])

  function applySearch(event: FormEvent) {
    event.preventDefault()
    setStatus('loading')
    setFilters((current) => ({
      ...current,
      page: 1,
      search: searchInput.trim() || undefined,
    }))
  }

  function updateEntityType(entityType: string) {
    setStatus('loading')
    setFilters((current) => ({
      ...current,
      entityType: entityType || undefined,
      page: 1,
    }))
  }

  function changePage(page: number) {
    setStatus('loading')
    setFilters((current) => ({ ...current, page }))
  }

  return (
    <section className="flex-1 space-y-5">
      <header>
        <p className="text-xs uppercase tracking-wide text-cyan-300">Administración</p>
        <h2 className="mt-1 text-xl font-semibold text-white">Registro de auditoría</h2>
        <p className="mt-1 text-sm text-slate-400">
          Consulta trazabilidad de cambios sobre equipos, préstamos, mantenimientos, alertas y adjuntos.
        </p>
      </header>

      <div className="rounded-lg border border-slate-800 bg-slate-900">
        <form
          className="grid gap-3 border-b border-slate-800 px-5 py-4 md:grid-cols-[1fr_220px_auto]"
          onSubmit={applySearch}
        >
          <label className="block text-sm">
            <span className="text-slate-500">Buscar por acción, entidad o IP</span>
            <input
              className="mt-1 h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 text-sm text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
              placeholder="Ej. equipment.updated, alert.resolved..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </label>
          <label className="block text-sm">
            <span className="text-slate-500">Entidad</span>
            <select
              className="mt-1 h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 text-sm text-slate-200 outline-none transition focus:border-cyan-500"
              value={filters.entityType ?? ''}
              onChange={(event) => updateEntityType(event.target.value)}
            >
              <option value="">Todas</option>
              <option value="equipment">Equipos</option>
              <option value="equipment_assignment">Asignaciones</option>
              <option value="equipment_loan">Préstamos</option>
              <option value="maintenance_schedule">Agenda de mantenimiento</option>
              <option value="maintenance_record">Registros de mantenimiento</option>
              <option value="failure_report">Reportes de falla</option>
              <option value="alert">Alertas</option>
              <option value="attachment">Adjuntos</option>
            </select>
          </label>
          <div className="flex items-end">
            <button
              className="h-10 rounded-md border border-cyan-700 px-4 text-sm font-medium text-cyan-100 transition hover:border-cyan-400 hover:text-white"
              type="submit"
            >
              Filtrar
            </button>
          </div>
        </form>

        {status === 'loading' ? (
          <div className="flex min-h-60 items-center justify-center px-4 py-12">
            <AppLoader label="Cargando auditoría..." />
          </div>
        ) : status === 'error' ? (
          <p className="px-5 py-10 text-center text-sm text-red-200">
            No fue posible consultar los registros de auditoría.
          </p>
        ) : entries.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">
            No hay registros de auditoría para los filtros seleccionados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-950 text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Usuario</th>
                  <th className="px-4 py-3 font-medium">Acción</th>
                  <th className="px-4 py-3 font-medium">Entidad</th>
                  <th className="px-4 py-3 font-medium">IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-t border-slate-800">
                    <td className="px-4 py-3 text-slate-300">{formatDateTime(entry.createdAt)}</td>
                    <td className="px-4 py-3 text-white">
                      {entry.user?.name ?? 'Sistema'}
                      {entry.user?.email && (
                        <span className="block text-xs text-slate-500">{entry.user.email}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-cyan-200">{entry.action}</td>
                    <td className="px-4 py-3 text-slate-300">
                      {entry.entityType ?? '-'}
                      {entry.entityId && (
                        <span className="block font-mono text-xs text-slate-500">{entry.entityId}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">{entry.ipAddress ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-slate-800 px-5 py-3 text-sm text-slate-400">
            <span>
              Página {meta.currentPage} de {meta.lastPage} ({meta.total} registros)
            </span>
            <div className="flex gap-2">
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 disabled:opacity-50"
                disabled={meta.currentPage <= 1}
                type="button"
                onClick={() => changePage(meta.currentPage - 1)}
              >
                Anterior
              </button>
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 disabled:opacity-50"
                disabled={meta.currentPage >= meta.lastPage}
                type="button"
                onClick={() => changePage(meta.currentPage + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
