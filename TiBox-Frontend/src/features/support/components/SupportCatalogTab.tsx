import { ErrorNotice } from '@/shared/ui'
import { useState, type FormEvent } from 'react'
import {
  createSupportCategory,
  createSupportSubtype,
  updateSupportCategory,
  updateSupportSubtype,
} from '../services/supportService'
import type { SupportCategory, SupportTicketPriority } from '../types'

type SupportCatalogTabProps = {
  canManage: boolean
  categories: SupportCategory[]
  onRefresh: () => Promise<void>
}

export function SupportCatalogTab({
  canManage,
  categories,
  onRefresh,
}: SupportCatalogTabProps) {
  const [catName, setCatName] = useState('')
  const [catDesc, setCatDesc] = useState('')
  const [subCategoryId, setSubCategoryId] = useState('')
  const [subName, setSubName] = useState('')
  const [subPriority, setSubPriority] = useState<SupportTicketPriority>('medium')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault()
    if (!catName.trim()) return
    setBusy(true)
    setError(null)
    try {
      await createSupportCategory({ name: catName.trim(), description: catDesc.trim() || null })
      setCatName('')
      setCatDesc('')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creando categoría')
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateSubtype(e: FormEvent) {
    e.preventDefault()
    const targetCategoryId = subCategoryId || categories[0]?.id
    if (!targetCategoryId || !subName.trim()) return
    setBusy(true)
    setError(null)
    try {
      await createSupportSubtype({
        categoryId: targetCategoryId,
        name: subName.trim(),
        defaultPriority: subPriority,
      })
      setSubName('')
      await onRefresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creando subtipo')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

      {canManage && (
        <div className="grid gap-4 lg:grid-cols-2">
          <form
            className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-4"
            onSubmit={handleCreateCategory}
          >
            <h3 className="text-sm font-semibold text-white">Nueva categoría de soporte</h3>
            <input
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              placeholder="Ej. Biometría y cámaras"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
            <input
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              placeholder="Descripción breve (opcional)"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
            />
            <button
              className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              disabled={busy}
              type="submit"
            >
              + Agregar categoría
            </button>
          </form>

          <form
            className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-4"
            onSubmit={handleCreateSubtype}
          >
            <h3 className="text-sm font-semibold text-white">Nuevo subtipo / motivo específico</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                value={subCategoryId || categories[0]?.id || ''}
                onChange={(e) => setSubCategoryId(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <select
                className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                value={subPriority}
                onChange={(e) => setSubPriority(e.target.value as SupportTicketPriority)}
              >
                <option value="low">Prioridad Baja</option>
                <option value="medium">Prioridad Media</option>
                <option value="high">Prioridad Alta</option>
                <option value="critical">Prioridad Crítica</option>
              </select>
            </div>
            <input
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              placeholder="Ej. Olvido de contraseña de equipo"
              required
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
            />
            <button
              className="rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
              disabled={busy || categories.length === 0}
              type="submit"
            >
              + Agregar subtipo
            </button>
          </form>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {categories.map((cat) => (
          <div key={cat.id} className="rounded-lg border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <h4 className="font-semibold text-white">
                  {cat.name}{' '}
                  {!cat.isActive && (
                    <span className="text-xs font-normal text-rose-300">(Inactiva)</span>
                  )}
                </h4>
                {cat.description && <p className="mt-0.5 text-xs text-slate-400">{cat.description}</p>}
              </div>
              {canManage && (
                <button
                  className="text-xs text-slate-400 hover:text-cyan-300"
                  type="button"
                  onClick={() =>
                    void updateSupportCategory(cat.id, { isActive: !cat.isActive }).then(onRefresh)
                  }
                >
                  {cat.isActive ? 'Desactivar' : 'Activar'}
                </button>
              )}
            </div>

            <ul className="mt-3 space-y-1.5 text-xs">
              {cat.subtypes.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded bg-slate-950/60 px-2.5 py-1.5"
                >
                  <span className={sub.isActive ? 'text-slate-200' : 'text-slate-500 line-through'}>
                    {sub.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400">{sub.defaultPriority}</span>
                    {canManage && (
                      <button
                        className="text-[11px] text-cyan-300 hover:underline"
                        type="button"
                        onClick={() =>
                          void updateSupportSubtype(sub.id, { isActive: !sub.isActive }).then(
                            onRefresh
                          )
                        }
                      >
                        {sub.isActive ? 'Ocultar' : 'Activar'}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
