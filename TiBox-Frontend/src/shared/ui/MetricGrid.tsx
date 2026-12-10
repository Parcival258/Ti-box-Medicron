import type { DashboardSummary } from '@/app/types/dashboard'
import type { DashboardStatsSize } from '@/shared/types/ui'

export type DashboardMetricKey =
  | 'total'
  | 'active'
  | 'inMaintenance'
  | 'damaged'
  | 'upcomingMaintenance'
  | 'overdueMaintenance'
  | 'expiringLeases'
  | 'expiringWarranties'

type MetricGridProps = {
  dashboard: DashboardSummary
  onSelectMetric?: (key: DashboardMetricKey) => void
  size: DashboardStatsSize
}

const sizeStyles: Record<
  DashboardStatsSize,
  { grid: string; card: string; label: string; value: string }
> = {
  compact: {
    card: 'p-3 sm:p-3',
    grid: 'grid-cols-2 gap-2 py-3 sm:py-4',
    label: 'text-xs',
    value: 'mt-1 text-2xl',
  },
  large: {
    card: 'p-3 sm:p-5',
    grid: 'grid-cols-2 gap-2 py-3 sm:gap-4 sm:py-7',
    label: 'text-xs sm:text-base',
    value: 'mt-1 text-2xl sm:mt-3 sm:text-4xl',
  },
  medium: {
    card: 'p-3 sm:p-4',
    grid: 'grid-cols-2 gap-2 py-3 sm:gap-3 sm:py-6',
    label: 'text-xs sm:text-sm',
    value: 'mt-1 text-2xl sm:mt-2 sm:text-3xl',
  },
}

export function MetricGrid({ dashboard, onSelectMetric, size }: MetricGridProps) {
  const styles = sizeStyles[size]
  const metrics: Array<{ key: DashboardMetricKey; label: string; value: number }> = [
    { key: 'total', label: 'Total equipos', value: dashboard.equipment.total },
    { key: 'active', label: 'Activos', value: dashboard.equipment.active },
    { key: 'inMaintenance', label: 'En mantenimiento', value: dashboard.equipment.inMaintenance },
    { key: 'damaged', label: 'Dañados', value: dashboard.equipment.damaged },
    { key: 'upcomingMaintenance', label: 'Mant. próximos', value: dashboard.maintenance.upcoming },
    { key: 'overdueMaintenance', label: 'Mant. vencidos', value: dashboard.maintenance.overdue },
    { key: 'expiringLeases', label: 'Arriendos por vencer', value: dashboard.expirations.leases },
    { key: 'expiringWarranties', label: 'Garantías por vencer', value: dashboard.expirations.warranties },
  ]

  return (
    <section className={`grid sm:grid-cols-2 lg:grid-cols-4 ${styles.grid}`}>
      {metrics.map(({ key, label, value }) => (
        <button
          key={key}
          className={`rounded-lg border border-slate-800 bg-slate-900 text-left transition hover:border-cyan-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500 ${styles.card}`}
          type="button"
          onClick={() => onSelectMetric?.(key)}
        >
          <p className={`${styles.label} min-h-8 text-slate-400 sm:min-h-0`}>{label}</p>
          <p className={`${styles.value} font-semibold leading-none text-white`}>{value}</p>
        </button>
      ))}
    </section>
  )
}
