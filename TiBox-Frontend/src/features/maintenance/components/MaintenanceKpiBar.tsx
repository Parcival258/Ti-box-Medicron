import type { MaintenanceRecordMetrics } from '../types'

type MaintenanceKpiBarProps = {
  canExport: boolean
  metrics: MaintenanceRecordMetrics | null
  onExportCsv: () => void
}

function formatCop(value: number) {
  return new Intl.NumberFormat('es-CO', {
    currency: 'COP',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}

export function MaintenanceKpiBar({
  canExport,
  metrics,
  onExportCsv,
}: MaintenanceKpiBarProps) {
  if (!metrics && !canExport) {
    return null
  }

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Cumplimiento"
            subtitle={metrics ? `${metrics.completed} de ${metrics.total} cerrados` : 'Sin datos'}
            value={metrics ? `${metrics.complianceRate}%` : '--'}
          />
          <KpiCard
            label="Tiempo prom. resolucion"
            subtitle="Recepcion a cierre (MTTR)"
            value={
              metrics?.avgResolutionHours !== null && metrics?.avgResolutionHours !== undefined
                ? `${metrics.avgResolutionHours} h`
                : 'Sin datos'
            }
          />
          <KpiCard
            label="Costo componentes"
            subtitle="Repuestos y materiales"
            value={metrics ? formatCop(metrics.totalComponentsCost) : '--'}
          />
          <KpiCard
            label="Costo total periodo"
            subtitle={
              metrics
                ? `Servicio / mano de obra: ${formatCop(metrics.totalServiceCost)}`
                : 'Sin datos'
            }
            value={metrics ? formatCop(metrics.totalCost) : '--'}
          />
        </div>
        <div className="flex shrink-0 items-center justify-end">
          <button
            className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!canExport}
            type="button"
            onClick={onExportCsv}
          >
            Exportar CSV
          </button>
        </div>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  subtitle,
  value,
}: {
  label: string
  subtitle: string
  value: string
}) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2.5">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
    </div>
  )
}
