import type { PaginationMeta } from '@/shared/types/pagination'

type MaintenancePaginationProps = {
  meta: PaginationMeta | null
  onPageChange: (page: number) => void
}

export function MaintenancePagination({ meta, onPageChange }: MaintenancePaginationProps) {
  if (!meta || meta.total === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-3 border-t border-slate-800 px-4 py-3 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
      <span>
        Pagina {meta.currentPage} de {meta.lastPage} · {meta.total} registros
      </span>
      {meta.lastPage > 1 && (
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={meta.currentPage <= 1}
            type="button"
            onClick={() => onPageChange(meta.currentPage - 1)}
          >
            Anterior
          </button>
          <button
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            disabled={meta.currentPage >= meta.lastPage}
            type="button"
            onClick={() => onPageChange(meta.currentPage + 1)}
          >
            Siguiente
          </button>
        </div>
      )}
    </div>
  )
}
