import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { AppLoader } from '@/shared/ui/Loaders'
import { formatDateTime } from '@/shared/utils/dateFormat'
import { useState } from 'react'
import {
  generateSupportExecutiveSummary,
  getSupportReportCsvUrl,
} from '../services/supportService'
import { hasDistinctSupportTimestamp } from '../utils/supportDateTime'
import type {
  SupportCategory,
  SupportReportPeriodType,
  SupportReportQuery,
  SupportReportResponse,
} from '../types'
import { CategoryBreakdownList, MonthlyTrendChart, WeeklyTrendChart } from './SupportCharts'

type SupportReportsTabProps = {
  catalogs: EquipmentCatalogs | null
  categories: SupportCategory[]
  loading: boolean
  onChangeQuery: (query: SupportReportQuery) => void
  query: SupportReportQuery
  report: SupportReportResponse | null
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

export function SupportReportsTab({
  catalogs,
  categories,
  loading,
  onChangeQuery,
  query,
  report,
}: SupportReportsTabProps) {
  const [aiSummaryOverride, setAiSummaryOverride] = useState<{
    key: string
    provider: string
    text: string
  } | null>(null)
  const [generatingSummary, setGeneratingSummary] = useState(false)
  const [copied, setCopied] = useState(false)

  const reportKey = report
    ? `${report.period.from ?? ''}:${report.period.to ?? ''}:${report.summary.totalTickets}`
    : ''
  const activeOverride = aiSummaryOverride?.key === reportKey ? aiSummaryOverride : null
  const executiveSummary = activeOverride?.text ?? report?.deterministicSummary ?? ''
  const summaryProvider = activeOverride?.provider ?? 'automático'

  async function handleEnhanceWithAi() {
    setGeneratingSummary(true)
    try {
      const res = await generateSupportExecutiveSummary(query)
      setAiSummaryOverride({
        key: reportKey,
        provider: res.providerUsed,
        text: res.summary,
      })
    } finally {
      setGeneratingSummary(false)
    }
  }

  async function handleCopySummary() {
    if (!executiveSummary) return
    await navigator.clipboard?.writeText(executiveSummary)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const currentYear = new Date().getFullYear()
  const yearOptions = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1]

  return (
    <div className="space-y-5">
      <div className="no-print space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'quarter', label: 'Trimestral' },
                { id: 'year', label: 'Anual' },
                { id: 'month', label: 'Mensual' },
                { id: 'custom', label: 'Personalizado' },
              ] as Array<{ id: SupportReportPeriodType; label: string }>
            ).map((period) => (
              <button
                key={period.id}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                  query.periodType === period.id
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
                type="button"
                onClick={() => onChangeQuery({ ...query, periodType: period.id })}
              >
                {period.label}
              </button>
            ))}

            {query.periodType !== 'custom' && (
              <select
                aria-label="Año del informe"
                className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                value={query.year}
                onChange={(e) => onChangeQuery({ ...query, year: Number(e.target.value) })}
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}

            {query.periodType === 'quarter' && (
              <select
                aria-label="Trimestre"
                className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                value={query.quarter ?? 1}
                onChange={(e) => onChangeQuery({ ...query, quarter: Number(e.target.value) })}
              >
                <option value={1}>Q1 (Ene – Mar)</option>
                <option value={2}>Q2 (Abr – Jun)</option>
                <option value={3}>Q3 (Jul – Sep)</option>
                <option value={4}>Q4 (Oct – Dic)</option>
              </select>
            )}

            {query.periodType === 'month' && (
              <select
                aria-label="Mes"
                className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                value={query.month ?? new Date().getMonth() + 1}
                onChange={(e) => onChangeQuery({ ...query, month: Number(e.target.value) })}
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            )}

            {query.periodType === 'custom' && (
              <>
                <input
                  aria-label="Fecha desde"
                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  type="date"
                  value={query.from ?? ''}
                  onChange={(e) => onChangeQuery({ ...query, from: e.target.value })}
                />
                <input
                  aria-label="Fecha hasta"
                  className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                  type="date"
                  value={query.to ?? ''}
                  onChange={(e) => onChangeQuery({ ...query, to: e.target.value })}
                />
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              className="rounded-md border border-emerald-700 bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:border-emerald-500"
              download
              href={getSupportReportCsvUrl(query)}
            >
              ⬇ Exportar Excel (CSV)
            </a>
            <button
              className="rounded-md border border-cyan-600 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              type="button"
              onClick={() => window.print()}
            >
              🖨 Imprimir / PDF
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filtrar informe por sede"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
            value={query.headquarterId ?? ''}
            onChange={(e) => onChangeQuery({ ...query, headquarterId: e.target.value || undefined })}
          >
            <option value="">Todas las sedes</option>
            {(catalogs?.headquarters ?? []).map((hq) => (
              <option key={hq.id} value={hq.id}>
                {hq.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar informe por técnico"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
            value={query.handledBy ?? ''}
            onChange={(e) => onChangeQuery({ ...query, handledBy: e.target.value || undefined })}
          >
            <option value="">Todos los técnicos</option>
            {(catalogs?.technicians ?? catalogs?.responsibles ?? []).map((tech) => (
              <option key={tech.id} value={tech.id}>
                {tech.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar informe por categoría"
            className="rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200"
            value={query.categoryId ?? ''}
            onChange={(e) => onChangeQuery({ ...query, categoryId: e.target.value || undefined })}
          >
            <option value="">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && !report ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 py-16">
          <AppLoader label="Generando informe de soporte..." />
        </div>
      ) : report ? (
        <div className="print-surface space-y-5">
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-cyan-300">
              Informe de Gestión TI · TiBox Medicron
            </p>
            <h2 className="mt-1 text-xl font-semibold text-white">{report.period.label}</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Del {report.period.from} al {report.period.to} (Comparado contra{' '}
              {report.period.previousFrom} al {report.period.previousTo})
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <MetricBox
                label="Total casos"
                note={
                  report.summary.volumeDeltaPercent !== null
                    ? `${report.summary.volumeDeltaPercent > 0 ? '+' : ''}${report.summary.volumeDeltaPercent}% vs previo (${report.summary.previousPeriodTotal})`
                    : `Previo: ${report.summary.previousPeriodTotal}`
                }
                value={String(report.summary.totalTickets)}
              />
              <MetricBox
                label="Resueltos"
                note={`${report.summary.resolutionRate}% tasa de cierre`}
                value={String(report.summary.resolvedTickets)}
              />
              <MetricBox
                label="Casos por semana"
                note="Promedio semanal"
                value={String(report.summary.weeklyAverageTickets)}
              />
              <MetricBox
                label="Tiempo promedio"
                note={`Mediana: ${report.summary.medianResolutionMinutes} min`}
                value={`${report.summary.avgResolutionMinutes} min`}
              />
              <MetricBox
                label="Horas invertidas"
                note={`${report.summary.escalatedTickets} escalados a falla`}
                value={`${report.summary.totalHoursInvested} h`}
              />
            </div>
          </div>

          <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">Resumen ejecutivo</h3>
                <p className="text-xs text-slate-400">
                  Listo para copiar en tu informe trimestral o anual (motor: {summaryProvider})
                </p>
              </div>
              <div className="no-print flex gap-2">
                <button
                  className="rounded-md border border-cyan-700 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:border-cyan-500 disabled:opacity-50"
                  disabled={generatingSummary}
                  type="button"
                  onClick={() => void handleEnhanceWithAi()}
                >
                  {generatingSummary ? 'Redactando...' : '✨ Redactar con IA'}
                </button>
                <button
                  className="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500"
                  type="button"
                  onClick={() => void handleCopySummary()}
                >
                  {copied ? '✓ Copiado' : 'Copiar texto'}
                </button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-line rounded-md border border-slate-800 bg-slate-950/60 p-3.5 text-sm leading-relaxed text-slate-200">
              {executiveSummary}
            </p>

            {report.highlights.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Hallazgos clave del periodo
                </p>
                <ul className="mt-2 grid gap-1.5 text-xs text-slate-300 sm:grid-cols-2">
                  {report.highlights.map((item) => (
                    <li
                      key={item}
                      className="rounded border border-slate-800 bg-slate-950/40 px-2.5 py-1.5"
                    >
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-7">
              <h3 className="text-sm font-semibold text-white">Casos atendidos por semana</h3>
              <div className="mt-3">
                <WeeklyTrendChart
                  data={report.weeklyTrend}
                  weeklyAverage={report.summary.weeklyAverageTickets}
                />
              </div>
            </section>
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-5">
              <h3 className="text-sm font-semibold text-white">Evolución mensual</h3>
              <div className="mt-3">
                <MonthlyTrendChart data={report.monthlyTrend} />
              </div>
            </section>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
              <h3 className="text-sm font-semibold text-white">
                Desglose completo por categoría y subtipo
              </h3>
              <div className="mt-3">
                <CategoryBreakdownList categories={report.byCategory} expandAll />
              </div>
            </section>

            <div className="space-y-5">
              <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                <h3 className="text-sm font-semibold text-white">Distribución por día y canal</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-medium uppercase tracking-wide text-slate-400">
                      Día de la semana
                    </p>
                    {report.byDayOfWeek.map((day) => (
                      <div key={day.dayIndex} className="flex justify-between">
                        <span className="text-slate-300">{day.dayLabel}</span>
                        <span className="font-semibold text-white">{day.count}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-medium uppercase tracking-wide text-slate-400">
                      Canal de registro
                    </p>
                    {report.bySource.map((src) => (
                      <div key={src.source} className="flex justify-between">
                        <span className="text-slate-300">{src.label}</span>
                        <span className="font-semibold text-white">
                          {src.count} ({src.percentage}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
                <h3 className="text-sm font-semibold text-white">Rendimiento por técnico y sede</h3>
                <div className="mt-3 space-y-3 text-xs">
                  <div>
                    <p className="mb-1.5 font-medium uppercase tracking-wide text-slate-400">
                      Por sede
                    </p>
                    {report.byHeadquarter.map((hq) => (
                      <div key={hq.headquarterId ?? hq.name} className="flex justify-between py-0.5">
                        <span className="text-slate-300">{hq.name}</span>
                        <span className="font-medium text-white">
                          {hq.count} ({hq.percentage}%) · {hq.avgMinutes} min
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-slate-800 pt-2.5">
                    <p className="mb-1.5 font-medium uppercase tracking-wide text-slate-400">
                      Por técnico
                    </p>
                    {report.byTechnician.map((tech) => (
                      <div key={tech.userId ?? tech.name} className="flex justify-between py-0.5">
                        <span className="text-slate-300">{tech.name}</span>
                        <span className="font-medium text-white">
                          {tech.count} ({tech.resolutionRate}% cierre · {tech.avgMinutes} min)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          </div>

          <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-sm font-semibold text-white">
              Detalle de casos del periodo ({report.tickets.length})
            </h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-2 py-2">#</th>
                    <th className="px-2 py-2">Fecha soporte</th>
                    <th className="px-2 py-2">Categoría / Subtipo</th>
                    <th className="px-2 py-2">Título / Solución</th>
                    <th className="px-2 py-2">Sede</th>
                    <th className="px-2 py-2">Técnico</th>
                    <th className="px-2 py-2">Tiempo</th>
                    <th className="px-2 py-2">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {report.tickets.slice(0, 150).map((t) => (
                    <tr key={t.id}>
                      <td className="px-2 py-2 font-mono text-slate-400">#{t.ticketNumber}</td>
                      <td className="px-2 py-2 text-slate-300">
                        <p>{formatDateTime(t.occurredAt, '—')}</p>
                        {hasDistinctSupportTimestamp(t.occurredAt, t.createdAt) && (
                          <p className="text-[11px] text-slate-400">
                            Reg: {formatDateTime(t.createdAt)}
                          </p>
                        )}
                      </td>
                      <td className="px-2 py-2 text-slate-300">
                        <span className="font-medium text-white">{t.categoryName}</span>
                        <br />
                        <span className="text-[11px] text-slate-400">{t.subtypeName}</span>
                      </td>
                      <td className="px-2 py-2 text-slate-200">
                        <span className="font-medium text-white">{t.title}</span>
                        {t.resolutionSummary && (
                          <p className="text-[11px] text-slate-400">{t.resolutionSummary}</p>
                        )}
                      </td>
                      <td className="px-2 py-2 text-slate-300">{t.headquarterName}</td>
                      <td className="px-2 py-2 text-slate-300">{t.handlerName}</td>
                      <td className="px-2 py-2 text-slate-300">
                        {t.durationMinutes !== null ? `${t.durationMinutes} min` : '—'}
                      </td>
                      <td className="px-2 py-2 text-slate-300">{t.statusLabel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function MetricBox({ label, note, value }: { label: string; note: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
      <p className="text-[11px] uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-xl font-semibold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-400">{note}</p>
    </div>
  )
}
