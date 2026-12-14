import { useState } from 'react'
import type { FailureReport } from '../../types/equipmentFailures'
import { formatDate } from '@/shared/utils/dateFormat'
import { failureStatusLabel, priorityLabel } from '@/shared/utils/enumLabels'

type LifeSheetOpenFailuresProps = {
  canCreateMaintenance?: boolean
  canResolve: boolean
  failures: FailureReport[]
  onCreateCorrectiveMaintenance?: (failureReportId: string) => Promise<void>
  onResolveFailure?: (failureReportId: string) => Promise<void>
}

export function LifeSheetOpenFailures({
  canCreateMaintenance,
  canResolve,
  failures,
  onCreateCorrectiveMaintenance,
  onResolveFailure,
}: LifeSheetOpenFailuresProps) {
  const [creatingId, setCreatingId] = useState<string | null>(null)

  if (failures.length === 0) {
    return (
      <section className="rounded-md border border-slate-800 bg-slate-950 px-3 py-3">
        <h3 className="text-sm font-semibold text-white">Fallas abiertas</h3>
        <p className="mt-2 text-sm text-slate-500">No hay fallas pendientes en este equipo.</p>
      </section>
    )
  }

  return (
    <section className="rounded-md border border-amber-800 bg-amber-950/30 px-3 py-3">
      <h3 className="text-sm font-semibold text-amber-100">Fallas abiertas</h3>
      <div className="mt-3 space-y-3">
        {failures.map((failure) => (
          <article key={failure.id} className="rounded-md border border-amber-900/70 bg-slate-950 p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-white">{failure.title}</p>
                <p className="mt-1 text-xs text-amber-200">
                  {failureStatusLabel(failure.status)} / Prioridad {priorityLabel(failure.priority)}
                </p>
                <p className="mt-2 text-sm text-slate-400">{failure.description}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Reportada el {formatDate(failure.createdAt)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {failure.maintenanceRecordId ? (
                  <span className="rounded-md border border-cyan-800 bg-cyan-950/40 px-2.5 py-1.5 text-xs font-medium text-cyan-200">
                    Correctivo vinculado
                  </span>
                ) : (
                  canCreateMaintenance &&
                  onCreateCorrectiveMaintenance && (
                    <button
                      className="rounded-md border border-cyan-700 px-3 py-2 text-xs font-medium text-cyan-100 transition hover:border-cyan-400 hover:text-white disabled:opacity-50"
                      disabled={creatingId === failure.id}
                      type="button"
                      onClick={() => {
                        setCreatingId(failure.id)
                        void onCreateCorrectiveMaintenance(failure.id).finally(() =>
                          setCreatingId(null)
                        )
                      }}
                    >
                      {creatingId === failure.id ? 'Creando...' : 'Crear correctivo'}
                    </button>
                  )
                )}
                {canResolve && (
                  <button
                    className="rounded-md border border-emerald-800 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:border-emerald-500 hover:text-white"
                    type="button"
                    onClick={() => onResolveFailure?.(failure.id)}
                  >
                    Resolver falla
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
