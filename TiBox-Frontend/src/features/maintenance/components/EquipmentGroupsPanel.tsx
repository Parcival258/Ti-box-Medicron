import { useState, type FormEvent } from 'react'
import type { ConfirmAction } from '@/app/hooks/useConfirmAction'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import type { Equipment } from '@/features/inventory/types/equipmentCore'
import type { EquipmentGroup, EquipmentGroupPayload, MaintenanceRecord } from '../types'
import {
  equipmentLocationLabel,
  equipmentSearchText,
  groupProgress,
  matchesHeadquarter,
  matchesLocationPart,
  uniqueEquipmentValues,
} from '../utils/maintenanceProcessUtils'
import {
  MaintenanceInput,
  MaintenanceSelect,
  MaintenanceTextarea,
} from './MaintenanceFieldControls'

type EquipmentGroupsPanelProps = {
  activeGroupId?: string
  canCreateSchedule: boolean
  canManageGroups: boolean
  equipment: Equipment[]
  equipmentGroups: EquipmentGroup[]
  onCreateGroup: (payload: EquipmentGroupPayload) => Promise<void>
  onDeleteGroup: (groupId: string) => Promise<void>
  onScheduleGroup: (groupId: string) => void
  onUpdateGroup: (groupId: string, payload: EquipmentGroupPayload) => Promise<void>
  records: MaintenanceRecord[]
  requestConfirmation: (action: ConfirmAction) => void
}

export function EquipmentGroupsPanel({
  activeGroupId,
  canCreateSchedule,
  canManageGroups,
  equipment,
  equipmentGroups,
  onCreateGroup,
  onDeleteGroup,
  onScheduleGroup,
  onUpdateGroup,
  records,
  requestConfirmation,
}: EquipmentGroupsPanelProps) {
  const [form, setForm] = useState({ description: '', equipmentIds: [] as string[], name: '' })
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [equipmentAreaFilter, setEquipmentAreaFilter] = useState('')
  const [equipmentFloorFilter, setEquipmentFloorFilter] = useState('')
  const [equipmentHeadquarterFilter, setEquipmentHeadquarterFilter] = useState('')
  const [equipmentOfficeFilter, setEquipmentOfficeFilter] = useState('')
  const [equipmentTypeFilter, setEquipmentTypeFilter] = useState('')
  const [equipmentQuery, setEquipmentQuery] = useState('')
  const [groupQuery, setGroupQuery] = useState('')
  const [state, setState] = useState<'idle' | 'saving' | 'deleting' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const selectedEquipment = equipment.filter((item) => form.equipmentIds.includes(item.id))
  const selectedIds = new Set(form.equipmentIds)
  const normalizedEquipmentQuery = equipmentQuery.trim().toLowerCase()
  const normalizedGroupQuery = groupQuery.trim().toLowerCase()
  const availableEquipment = equipment.filter((item) => !selectedIds.has(item.id))
  const equipmentFloorOptions = uniqueEquipmentValues(
    availableEquipment.filter((item) => matchesHeadquarter(item, equipmentHeadquarterFilter)),
    (item) => item.location?.floor
  )
  const equipmentAreaOptions = uniqueEquipmentValues(
    availableEquipment.filter(
      (item) =>
        matchesHeadquarter(item, equipmentHeadquarterFilter) &&
        matchesLocationPart(item.location?.floor, equipmentFloorFilter)
    ),
    (item) => item.location?.area
  )
  const equipmentOfficeOptions = uniqueEquipmentValues(
    availableEquipment.filter(
      (item) =>
        matchesHeadquarter(item, equipmentHeadquarterFilter) &&
        matchesLocationPart(item.location?.floor, equipmentFloorFilter) &&
        matchesLocationPart(item.location?.area, equipmentAreaFilter)
    ),
    (item) => item.location?.office
  )
  const filteredEquipment = availableEquipment
    .filter((item) => matchesHeadquarter(item, equipmentHeadquarterFilter))
    .filter((item) => matchesLocationPart(item.location?.floor, equipmentFloorFilter))
    .filter((item) => matchesLocationPart(item.location?.area, equipmentAreaFilter))
    .filter((item) => matchesLocationPart(item.location?.office, equipmentOfficeFilter))
    .filter((item) => !equipmentTypeFilter || item.type === equipmentTypeFilter)
    .filter((item) =>
      equipmentSearchText(item).toLowerCase().includes(normalizedEquipmentQuery)
    )
  const matchingEquipment = filteredEquipment.slice(0, 20)
  const visibleGroups = equipmentGroups.filter((group) => {
    if (!normalizedGroupQuery) {
      return true
    }

    return `${group.name} ${group.equipment.map((item) => item.internalCode).join(' ')}`
      .toLowerCase()
      .includes(normalizedGroupQuery)
  })
  const isEditing = Boolean(editingGroupId)

  function clearEquipmentFilters() {
    setEquipmentAreaFilter('')
    setEquipmentFloorFilter('')
    setEquipmentHeadquarterFilter('')
    setEquipmentOfficeFilter('')
    setEquipmentTypeFilter('')
  }

  function resetForm() {
    setForm({ description: '', equipmentIds: [], name: '' })
    setEditingGroupId(null)
    clearEquipmentFilters()
    setEquipmentQuery('')
    setErrorMessage(null)
    setState('idle')
  }

  function editGroup(group: EquipmentGroup) {
    setEditingGroupId(group.id)
    setForm({
      description: group.description ?? '',
      equipmentIds: group.equipment.map((item) => item.id),
      name: group.name,
    })
    clearEquipmentFilters()
    setEquipmentQuery('')
    setErrorMessage(null)
    setState('idle')
  }

  function changeEquipmentHeadquarterFilter(value: string) {
    setEquipmentHeadquarterFilter(value)
    setEquipmentFloorFilter('')
    setEquipmentAreaFilter('')
    setEquipmentOfficeFilter('')
  }

  function changeEquipmentFloorFilter(value: string) {
    setEquipmentFloorFilter(value)
    setEquipmentAreaFilter('')
    setEquipmentOfficeFilter('')
  }

  function changeEquipmentAreaFilter(value: string) {
    setEquipmentAreaFilter(value)
    setEquipmentOfficeFilter('')
  }

  function addEquipment(equipmentId: string) {
    setForm((current) => ({
      ...current,
      equipmentIds: current.equipmentIds.includes(equipmentId)
        ? current.equipmentIds
        : [...current.equipmentIds, equipmentId],
    }))
    setEquipmentQuery('')
  }

  function removeEquipment(equipmentId: string) {
    setForm((current) => ({
      ...current,
      equipmentIds: current.equipmentIds.filter((id) => id !== equipmentId),
    }))
  }

  async function submitGroup(event: FormEvent) {
    event.preventDefault()

    if (!canManageGroups) {
      return
    }

    setState('saving')
    setErrorMessage(null)

    try {
      const payload = {
        description: form.description,
        equipmentIds: form.equipmentIds,
        name: form.name,
      }

      if (editingGroupId) {
        await onUpdateGroup(editingGroupId, payload)
      } else {
        await onCreateGroup(payload)
      }

      resetForm()
    } catch (error) {
      setState('error')
      setErrorMessage(formatApiError(error, 'No fue posible guardar el grupo.'))
    }
  }

  function requestDeleteGroup(group: EquipmentGroup) {
    if (!canManageGroups) {
      return
    }

    requestConfirmation({
      confirmLabel: 'Eliminar grupo',
      message: `Se eliminara el grupo "${group.name}". Los equipos no se eliminan del inventario.`,
      title: 'Confirmar eliminacion de grupo',
      onConfirm: () => {
        setState('deleting')
        void onDeleteGroup(group.id)
          .then(() => {
            if (editingGroupId === group.id) {
              resetForm()
            } else {
              setState('idle')
            }
          })
          .catch(() => setState('error'))
      },
    })
  }

  return (
    <div className={canManageGroups ? 'grid gap-4 xl:grid-cols-[minmax(0,1fr)_420px]' : 'grid gap-4'}>
      <section className="rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Grupos de equipos</h3>
            <p className="text-sm text-slate-400">
              Organiza equipos y revisa el avance del mantenimiento por grupo.
            </p>
          </div>
          <MaintenanceInput
            label="Buscar grupo o equipo"
            value={groupQuery}
            onChange={setGroupQuery}
          />
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {visibleGroups.map((group) => (
            <EquipmentGroupCard
              active={activeGroupId === group.id || editingGroupId === group.id}
              canCreateSchedule={canCreateSchedule}
              canManageGroups={canManageGroups}
              deleting={state === 'deleting'}
              group={group}
              key={group.id}
              records={records}
              onDelete={() => requestDeleteGroup(group)}
              onEdit={() => editGroup(group)}
              onScheduleNext={() => onScheduleGroup(group.id)}
            />
          ))}
          {visibleGroups.length === 0 && (
            <p className="rounded-md border border-slate-800 bg-slate-950 px-4 py-8 text-center text-sm text-slate-500 md:col-span-2">
              Sin grupos para la busqueda actual.
            </p>
          )}
        </div>
      </section>

      {canManageGroups && (
        <form className="rounded-lg border border-slate-800 bg-slate-900 p-4" onSubmit={submitGroup}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-white">
                {isEditing ? 'Editar grupo' : 'Crear grupo'}
              </h3>
              <p className="text-sm text-slate-400">{selectedEquipment.length} equipos seleccionados</p>
            </div>
            <button
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500"
              type="button"
              onClick={resetForm}
            >
              Limpiar
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <MaintenanceInput
              label="Nombre del grupo"
              maxLength={120}
              minLength={2}
              required
              value={form.name}
              onChange={(name) => setForm({ ...form, name })}
            />
            <MaintenanceTextarea
              label="Descripcion"
              minHeightClassName="min-h-20"
              value={form.description}
              onChange={(description) => setForm({ ...form, description })}
            />

            <label className="block text-sm">
              <span className="text-slate-500">Buscar equipos para agregar</span>
              <input
                className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition placeholder:text-slate-600 focus:border-cyan-500"
                placeholder="Codigo, tipo, marca, sede, piso, area u oficina"
                type="text"
                value={equipmentQuery}
                onChange={(event) => setEquipmentQuery(event.target.value)}
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <MaintenanceSelect
                label="Sede"
                value={equipmentHeadquarterFilter}
                options={uniqueEquipmentValues(availableEquipment, (item) => item.headquarter?.name).map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={changeEquipmentHeadquarterFilter}
              />
              <MaintenanceSelect
                label="Tipo"
                value={equipmentTypeFilter}
                options={uniqueEquipmentValues(availableEquipment, (item) => item.type).map((value) => ({
                  label: value,
                  value,
                }))}
                onChange={setEquipmentTypeFilter}
              />
              <MaintenanceSelect
                label="Piso"
                value={equipmentFloorFilter}
                options={equipmentFloorOptions.map((value) => ({ label: value, value }))}
                onChange={changeEquipmentFloorFilter}
              />
              <MaintenanceSelect
                label="Area"
                value={equipmentAreaFilter}
                options={equipmentAreaOptions.map((value) => ({ label: value, value }))}
                onChange={changeEquipmentAreaFilter}
              />
              <MaintenanceSelect
                label="Oficina"
                value={equipmentOfficeFilter}
                options={equipmentOfficeOptions.map((value) => ({ label: value, value }))}
                onChange={setEquipmentOfficeFilter}
              />
              <div className="flex items-end gap-2">
                <span className="rounded-md border border-slate-800 px-3 py-2 text-sm text-slate-400">
                  {filteredEquipment.length}/{availableEquipment.length}
                </span>
                <button
                  className="rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:border-slate-500 hover:text-white"
                  type="button"
                  onClick={clearEquipmentFilters}
                >
                  Limpiar filtros
                </button>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto rounded-md border border-slate-800 bg-slate-950">
              {matchingEquipment.map((item) => (
                <button
                  className="block w-full border-b border-slate-800 px-3 py-2 text-left text-sm text-slate-200 last:border-b-0 hover:bg-slate-800"
                  key={item.id}
                  type="button"
                  onClick={() => addEquipment(item.id)}
                >
                  <span className="block font-medium">{item.internalCode}</span>
                  <span className="text-xs text-slate-500">
                    {item.type} {item.brand ? `/ ${item.brand}` : ''} {item.model ? `/ ${item.model}` : ''}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {equipmentLocationLabel(item)}
                  </span>
                </button>
              ))}
              {matchingEquipment.length === 0 && (
                <p className="px-3 py-3 text-sm text-slate-500">Sin equipos disponibles.</p>
              )}
            </div>

            <div className="rounded-md border border-slate-800 bg-slate-950 p-3">
              <p className="text-xs font-medium uppercase text-slate-500">Vista previa del grupo</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedEquipment.map((item) => (
                  <span
                    className="inline-flex max-w-full items-center gap-2 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                    key={item.id}
                  >
                    <span className="truncate">{item.internalCode} / {item.type}</span>
                    <button
                      className="text-slate-500 transition hover:text-red-200"
                      type="button"
                      onClick={() => removeEquipment(item.id)}
                    >
                      Quitar
                    </button>
                  </span>
                ))}
                {selectedEquipment.length === 0 && (
                  <p className="text-sm text-slate-500">Selecciona equipos para formar el grupo.</p>
                )}
              </div>
            </div>

            {state === 'error' && (
              <p className="rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-xs text-red-200">
                {errorMessage ?? 'No fue posible guardar el grupo.'}
              </p>
            )}
            <button
              className="w-full rounded-md border border-cyan-700 px-3 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-400 disabled:opacity-60"
              disabled={state === 'saving' || form.name.trim().length < 2}
              type="submit"
            >
              {state === 'saving' ? 'Guardando...' : isEditing ? 'Guardar cambios' : 'Crear grupo'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

function EquipmentGroupCard({
  active,
  canCreateSchedule,
  canManageGroups,
  deleting,
  group,
  onDelete,
  onEdit,
  onScheduleNext,
  records,
}: {
  active: boolean
  canCreateSchedule: boolean
  canManageGroups: boolean
  deleting: boolean
  group: EquipmentGroup
  records: MaintenanceRecord[]
  onDelete: () => void
  onEdit: () => void
  onScheduleNext: () => void
}) {
  const progress = groupProgress(group, records)
  const canScheduleNext = canCreateSchedule && progress.total > 0 && progress.percent === 100

  return (
    <div
      className={`rounded-md border p-4 ${
        active
          ? 'border-cyan-700 bg-cyan-500/10'
          : 'border-slate-800 bg-slate-950'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-100">{group.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            {group.equipment.map((item) => item.internalCode).join(', ') || 'Sin equipos'}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">
          {group.equipment.length}
        </span>
      </div>
      <GroupProgress group={group} records={records} />
      {(canScheduleNext || canManageGroups) && (
        <div className="mt-4 flex flex-wrap gap-2">
          {canScheduleNext && (
            <button
              className="rounded-md border border-cyan-700 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:border-cyan-400"
              type="button"
              onClick={onScheduleNext}
            >
              Programar siguiente
            </button>
          )}
          {canManageGroups && (
            <>
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500"
                type="button"
                onClick={onEdit}
              >
                Editar
              </button>
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-red-500 hover:text-red-100 disabled:opacity-50"
                disabled={deleting}
                type="button"
                onClick={onDelete}
              >
                Eliminar
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function GroupProgress({ group, records }: { group: EquipmentGroup; records: MaintenanceRecord[] }) {
  const { percent } = groupProgress(group, records)

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Avance del grupo</span>
        <span>{percent}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
