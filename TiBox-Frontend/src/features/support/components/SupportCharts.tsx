import { useState } from 'react'
import type { CategoryBreakdown, MonthlyTrendPoint, WeeklyTrendPoint } from '../types'

export function WeeklyTrendChart({
  data,
  weeklyAverage,
}: {
  data: WeeklyTrendPoint[]
  weeklyAverage: number
}) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-slate-400">Sin datos semanales en el rango.</p>
  }

  const maxVal = Math.max(1, ...data.map((d) => d.total))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span>Promedio semanal: <strong className="text-cyan-300">{weeklyAverage} casos/sem</strong></span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500/80" /> Atendidos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Resueltos
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-[460px] items-end gap-2 pt-6" style={{ height: 190 }}>
          {data.map((point) => {
            const totalHeight = Math.max(point.total > 0 ? 10 : 3, Math.round((point.total / maxVal) * 125))
            const resolvedHeight =
              point.total > 0 ? Math.round((point.resolved / point.total) * totalHeight) : 0

            return (
              <div
                key={point.weekKey}
                className="group relative flex flex-1 flex-col items-center justify-end gap-1.5"
                title={`${point.weekLabel}: ${point.total} casos (${point.resolved} resueltos · ${point.avgMinutes} min prom.)`}
              >
                <span className="text-[11px] font-medium text-slate-300">
                  {point.total > 0 ? point.total : ''}
                </span>
                <div
                  className="relative w-full max-w-[34px] overflow-hidden rounded-t-md bg-cyan-500/75 transition-all group-hover:bg-cyan-400"
                  style={{ height: `${totalHeight}px` }}
                >
                  {resolvedHeight > 0 && (
                    <div
                      className="absolute bottom-0 left-0 right-0 bg-emerald-400/90"
                      style={{ height: `${resolvedHeight}px` }}
                    />
                  )}
                </div>
                <span className="max-w-full truncate text-[10px] text-slate-400">
                  {point.weekLabel.replace('Sem ', 'S')}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function MonthlyTrendChart({ data }: { data: MonthlyTrendPoint[] }) {
  if (data.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">Sin datos mensuales.</p>
  }

  const maxVal = Math.max(1, ...data.map((d) => d.total))

  return (
    <div className="space-y-2.5">
      {data.map((point) => {
        const widthPct = Math.max(point.total > 0 ? 6 : 0, Math.round((point.total / maxVal) * 100))
        return (
          <div key={point.monthKey} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">{point.monthLabel}</span>
              <span className="text-slate-400">
                <strong className="text-white">{point.total}</strong> casos · {point.resolved} resueltos ·{' '}
                {point.avgMinutes} min prom.
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CategoryBreakdownList({
  categories,
  expandAll = false,
}: {
  categories: CategoryBreakdown[]
  expandAll?: boolean
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  if (categories.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-400">No hay casos clasificados aún.</p>
  }

  const maxCount = Math.max(1, ...categories.map((c) => c.count))

  return (
    <div className="space-y-3">
      {categories.map((cat) => {
        const key = cat.categoryId ?? cat.name
        const isOpen = expandAll || Boolean(expanded[key])
        const barWidth = Math.max(6, Math.round((cat.count / maxCount) * 100))

        return (
          <div key={key} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
            <button
              className="flex w-full items-center justify-between gap-3 text-left"
              type="button"
              onClick={() => setExpanded((curr) => ({ ...curr, [key]: !curr[key] }))}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-white">{cat.name}</span>
                  <span className="shrink-0 text-xs text-slate-300">
                    <strong>{cat.count}</strong> casos ({cat.percentage}%) · {cat.avgMinutes} min prom.
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-500"
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
              {!expandAll && cat.subtypes.length > 0 && (
                <span className="text-xs text-cyan-300">{isOpen ? '▲' : '▼'}</span>
              )}
            </button>

            {isOpen && cat.subtypes.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-2.5">
                {cat.subtypes.map((sub) => (
                  <div
                    key={sub.subtypeId ?? sub.name}
                    className="flex items-center justify-between gap-2 text-xs text-slate-300"
                  >
                    <span className="truncate pl-2">• {sub.name}</span>
                    <span className="shrink-0 text-slate-400">
                      <strong className="text-slate-200">{sub.count}</strong> ({sub.percentage}%) ·{' '}
                      {sub.avgMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
