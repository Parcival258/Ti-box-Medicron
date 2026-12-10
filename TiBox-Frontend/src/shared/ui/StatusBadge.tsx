import { equipmentStatusLabel } from '@/shared/utils/enumLabels'

const equipmentStatusStyles: Record<string, string> = {
  active: 'border-emerald-800 bg-emerald-950/30 text-emerald-200',
  inactive: 'border-slate-700 bg-slate-950 text-slate-300',
  in_maintenance: 'border-amber-800 bg-amber-950/40 text-amber-200',
  damaged: 'border-red-800 bg-red-950/40 text-red-200',
  retired: 'border-slate-700 bg-slate-950 text-slate-400',
  lost: 'border-rose-800 bg-rose-950/40 text-rose-200',
}

export function EquipmentStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex shrink-0 rounded-md border px-2 py-1 text-xs font-medium ${
        equipmentStatusStyles[status] ?? 'border-slate-700 bg-slate-950 text-slate-300'
      }`}
    >
      {equipmentStatusLabel(status)}
    </span>
  )
}
