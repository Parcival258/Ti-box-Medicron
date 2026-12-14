import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { AppLoader } from '@/shared/ui/Loaders'
import type { SupportDashboardResponse } from '../types'
import { CategoryBreakdownList, WeeklyTrendChart } from './SupportCharts'

type SupportDashboardTabProps = {
  catalogs: EquipmentCatalogs | null
  dashboard: SupportDashboardResponse | null
  days: number
  headquarterId: string
  loading: boolean
  onChangeDays: (days: number) => void
  onChangeHeadquarter: (headquarterId: string) => void
  onOpenDrafts: () => void
  onOpenReports: () => void
  onOpenVoiceModal: () => void
}

function formatDelta(value: number | null) {
  if (value === null) return 'Sin periodo previo'
  if (value === 0) return 'Igual al periodo anterior'
  const prefix = value > 0 ? '+' : ''
  return `${prefix}${value}% vs. periodo anterior`
}

export function SupportDashboardTab({
  catalogs,
  dashboard,
  days,
  headquarterId,
  loading,
  onChangeDays,
  onChangeHeadquarter,
  onOpenDrafts,
  onOpenReports,
  onOpenVoiceModal,
}: SupportDashboardTabProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: '7 días', value: 7 },
            { label: '30 días', value: 30 },
            { label: 'Trimestre (90d)', value: 90 },
            { label: 'Año (365d)', value: 365 },
          ].map((option) => (
            <button
              key={option.value}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                days === option.value
                  ? 'border-cyan-500 bg-cyan-950/40 text-cyan-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
              type="button"
              onClick={() => onChangeDays(option.value)}
            >
              {option.label}
            </button>
          ))}

          <select
            aria-label="Filtrar dashboard por sede"
            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200"
            value={headquarterId}
            onChange={(e) => onChangeHeadquarter(e.target.value)}
          >
            <option value="">Todas las sedes</option>
            {(catalogs?.headquarters ?? []).map((hq) => (
              <option key={hq.id} value={hq.id}>
                {hq.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            className="rounded-md border border-cyan-600 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25"
            type="button"
            onClick={onOpenVoiceModal}
          >
            🎙️ Registrar por voz
          </button>
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500"
            type="button"
            onClick={onOpenReports}
          >
            📊 Ver informe trimestral / anual
          </button>
        </div>
      </div>

      {loading && !dashboard ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 py-16">
          <AppLoader label="Cargando dashboard de soporte..." />
        </div>
      ) : dashboard ? (
        <>
          {dashboard.summary.draftTickets > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-800 bg-amber-950/30 px-4 py-3">
              <p className="text-sm text-amber-200">
                Tienes <strong>{dashboard.summary.draftTickets}</strong> borrador
                {dashboard.summary.draftTickets === 1 ? '' : 'es'} de voz/Telegram esperando
                confirmación para sumar a los informes.
              </p>
              <button
                className="rounded-md border border-amber-500 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
                type="button"
                onClick={onOpenDrafts}
              >
                Revisar borradores
              </button>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <KpiCard
              label="Casos atendidos"
              sublabel={formatDelta(dashboard.summary.volumeDeltaPercent)}
              value={String(dashboard.summary.totalTickets)}
            />
            <KpiCard
              accent="emerald"
              label="Resueltos"
              sublabel={`${dashboard.summary.resolutionRate}% tasa de resolución`}
              value={String(dashboard.summary.resolvedTickets)}
            />
            <KpiCard
              accent="cyan"
              label="Promedio / semana"
              sublabel={`${dashboard.summary.openTickets} abiertos en curso`}
              value={`${dashboard.summary.weeklyAverageTickets}`}
            />
            <KpiCard
              label="Tiempo promedio"
              sublabel={`Mediana: ${dashboard.summary.medianResolutionMinutes} min`}
              value={`${dashboard.summary.avgResolutionMinutes} min`}
            />
            <KpiCard
              label="Horas en soporte"
              sublabel={`${dashboard.summary.escalatedTickets} escalados a falla`}
              value={`${dashboard.summary.totalHoursInvested} h`}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-7">
              <h3 className="text-sm font-semibold text-white">Casos atendidos por semana</h3>
              <p className="mt-0.5 text-xs text-slate-400">{dashboard.range.label}</p>
              <div className="mt-3">
                <WeeklyTrendChart
                  data={dashboard.weeklyTrend}
                  weeklyAverage={dashboard.summary.weeklyAverageTickets}
                />
              </div>
            </section>

            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-5">
              <h3 className="text-sm font-semibold text-white">Motivos específicos más frecuentes</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Subtipos reales para seguimiento trimestral y anual
              </p>
              <div className="mt-3 space-y-2">
                {dashboard.topSubtypes.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Sin subtipos registrados aún en este rango.
                  </p>
                ) : (
                  dashboard.topSubtypes.slice(0, 7).map((sub) => (
                    <div
                      key={sub.subtypeId ?? sub.name}
                      className="flex items-center justify-between gap-3 rounded-md border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-white">{sub.name}</p>
                        <p className="truncate text-[11px] text-slate-400">{sub.categoryName}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-semibold text-cyan-300">{sub.count} casos</p>
                        <p className="text-[11px] text-slate-400">{sub.avgMinutes} min prom.</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
              <h3 className="text-sm font-semibold text-white">Distribución por categoría</h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Haz clic en una categoría para ver sus subtipos
              </p>
              <div className="mt-3">
                <CategoryBreakdownList categories={dashboard.byCategory} />
              </div>
            </section>

            <div className="space-y-5">
              <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                <h3 className="text-sm font-semibold text-white">Atención por sede y técnico</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                      Sedes
                    </p>
                    <div className="space-y-1.5 text-xs">
                      {dashboard.byHeadquarter.length === 0 ? (
                        <p className="text-slate-500">Sin datos</p>
                      ) : (
                        dashboard.byHeadquarter.map((hq) => (
                          <div key={hq.headquarterId ?? hq.name} className="flex justify-between gap-2">
                            <span className="truncate text-slate-300">{hq.name}</span>
                            <span className="shrink-0 font-medium text-white">
                              {hq.count} ({hq.percentage}%)
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                      Técnicos
                    </p>
                    <div className="space-y-1.5 text-xs">
                      {dashboard.byTechnician.length === 0 ? (
                        <p className="text-slate-500">Sin datos</p>
                      ) : (
                        dashboard.byTechnician.map((tech) => (
                          <div key={tech.userId ?? tech.name} className="flex justify-between gap-2">
                            <span className="truncate text-slate-300">{tech.name}</span>
                            <span className="shrink-0 font-medium text-white">
                              {tech.count} · {tech.avgMinutes}m
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                <h3 className="text-sm font-semibold text-white">Reincidencia (equipos y áreas)</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                      Equipos con ≥2 casos
                    </p>
                    {dashboard.recurringEquipment.length === 0 ? (
                      <p className="text-xs text-slate-500">Sin equipos reincidentes.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {dashboard.recurringEquipment.map((eq) => (
                          <li key={eq.equipmentId} className="flex justify-between gap-2">
                            <span className="truncate text-slate-300">
                              {eq.internalCode} · {eq.label}
                            </span>
                            <span className="shrink-0 font-semibold text-rose-300">{eq.count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                      Áreas más atendidas
                    </p>
                    {dashboard.recurringLocations.length === 0 ? (
                      <p className="text-xs text-slate-500">Sin áreas registradas.</p>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {dashboard.recurringLocations.slice(0, 5).map((loc) => (
                          <li key={loc.locationId} className="flex justify-between gap-2">
                            <span className="truncate text-slate-300">{loc.label}</span>
                            <span className="shrink-0 font-semibold text-cyan-300">{loc.count}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

function KpiCard({
  accent = 'slate',
  label,
  sublabel,
  value,
}: {
  accent?: 'slate' | 'emerald' | 'cyan'
  label: string
  sublabel: string
  value: string
}) {
  const valueClass =
    accent === 'emerald'
      ? 'text-emerald-300'
      : accent === 'cyan'
        ? 'text-cyan-300'
        : 'text-white'

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className={`mt-1.5 text-2xl font-semibold ${valueClass}`}>{value}</p>
      <p className="mt-1 text-xs text-slate-400">{sublabel}</p>
    </div>
  )
}
