import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ConfirmAction } from '@/app/hooks/useConfirmAction'
import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import type { Equipment } from '@/features/inventory/types/equipmentCore'
import type { PaginationMeta } from '@/shared/types/pagination'
import type { ModuleState } from '@/shared/types/ui'
import { EquipmentGroupsPanel } from '../components/EquipmentGroupsPanel'
import { MaintenanceKpiBar } from '../components/MaintenanceKpiBar'
import { MaintenanceProcessInbox } from '../components/MaintenanceProcessInbox'
import { MaintenanceRecordDetail, ProcessDetailEmptyState } from '../components/MaintenanceRecordDetail'
import { MaintenanceScheduleBoard } from '../components/MaintenanceScheduleBoard'
import { MaintenanceTabs, type MaintenanceTab } from '../components/MaintenanceTabs'
import { getMaintenanceAttachments, getMaintenanceHistory } from '../services/maintenanceService'
import type {
  EquipmentGroup,
  EquipmentGroupPayload,
  FinishMaintenanceSchedulePayload,
  MaintenanceAttachment,
  MaintenanceFilters,
  MaintenanceHistoryItem,
  MaintenanceRecord,
  MaintenanceRecordMetrics,
  MaintenanceSchedule,
  MaintenanceScheduleFilters,
  MaintenanceScheduleSummary,
  MaintenanceStage,
} from '../types'
import { downloadMaintenanceCsv } from '../utils/maintenanceCsv'
import {
  cleanMaintenanceFilters,
  getProcessMetrics,
  latestRecordByEquipment,
  type StagePayload,
} from '../utils/maintenanceProcessUtils'

type MaintenancePageProps = {
  canClose: boolean
  canCreate: boolean
  canManageGroups: boolean
  canUpdate: boolean
  catalogs: EquipmentCatalogs | null
  equipment: Equipment[]
  equipmentGroups: EquipmentGroup[]
  filters: MaintenanceFilters
  metrics?: MaintenanceRecordMetrics | null
  records: MaintenanceRecord[]
  recordsMeta?: PaginationMeta | null
  scheduleFilters?: MaintenanceScheduleFilters
  schedules: MaintenanceSchedule[]
  schedulesMeta?: PaginationMeta | null
  scheduleSummary?: MaintenanceScheduleSummary | null
  status: ModuleState
  onCancel: (scheduleId: string) => void
  onChangeFilters: (filters: MaintenanceFilters) => void
  onChangeScheduleFilters?: (filters: MaintenanceScheduleFilters) => void
  onCreateGroup: (payload: EquipmentGroupPayload) => Promise<void>
  onDeleteGroup: (groupId: string) => Promise<void>
  onCreateSchedule: () => void
  onFindRecordByScheduleId?: (scheduleId: string) => Promise<MaintenanceRecord | null>
  onScheduleGroup: (groupId: string) => void
  onFinish: (schedule: MaintenanceSchedule, payload: FinishMaintenanceSchedulePayload) => Promise<void>
  onMarkPending: (scheduleId: string) => void
  onReschedule: (scheduleId: string, scheduledFor: string) => void
  onStart: (scheduleId: string) => void
  onUpdateClosure: (recordId: string, payload: StagePayload) => Promise<void>
  onUpdateExecution: (recordId: string, payload: StagePayload) => Promise<void>
  onUpdateGroup: (groupId: string, payload: EquipmentGroupPayload) => Promise<void>
  onUpdateReception: (recordId: string, payload: StagePayload) => Promise<void>
  onDeleteEvidence: (recordId: string, attachmentId: string) => Promise<void>
  onUploadEvidence: (recordId: string, stage: MaintenanceStage, file: File) => Promise<unknown>
  requestConfirmation: (action: ConfirmAction) => void
}

export function MaintenancePage({
  canClose,
  canCreate,
  canManageGroups,
  canUpdate,
  catalogs,
  equipment,
  equipmentGroups,
  filters,
  metrics = null,
  onCancel,
  onChangeFilters,
  onChangeScheduleFilters = () => undefined,
  onCreateGroup,
  onDeleteGroup,
  onCreateSchedule,
  onFindRecordByScheduleId,
  onScheduleGroup,
  onFinish,
  onMarkPending,
  onReschedule,
  onStart,
  onUpdateClosure,
  onUpdateExecution,
  onUpdateGroup,
  onUpdateReception,
  onDeleteEvidence,
  onUploadEvidence,
  records,
  recordsMeta = null,
  requestConfirmation,
  scheduleFilters = { openOnly: true, page: 1, perPage: 20 },
  schedules,
  schedulesMeta = null,
  scheduleSummary = null,
  status,
}: MaintenancePageProps) {
  const [activeTab, setActiveTab] = useState<MaintenanceTab>('processes')
  const [activeType, setActiveType] = useState<'preventive' | 'corrective'>(
    filters.maintenanceType ?? 'preventive'
  )
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(records[0]?.id ?? null)
  const [pinnedRecord, setPinnedRecord] = useState<MaintenanceRecord | null>(null)
  const [activeStage, setActiveStage] = useState<MaintenanceStage>(
    () => records[0]?.currentStage ?? 'reception'
  )
  const [attachments, setAttachments] = useState<MaintenanceAttachment[]>([])
  const [history, setHistory] = useState<MaintenanceHistoryItem[]>([])

  const visibleRecords = useMemo(
    () => records.filter((record) => record.maintenanceType === activeType),
    [activeType, records]
  )
  const inboxRecords = useMemo(
    () =>
      filters.equipmentGroupId ? latestRecordByEquipment(visibleRecords) : visibleRecords,
    [filters.equipmentGroupId, visibleRecords]
  )
  const processMetrics = useMemo(() => getProcessMetrics(inboxRecords), [inboxRecords])
  const selectedRecord =
    inboxRecords.find((record) => record.id === selectedRecordId) ??
    (pinnedRecord?.id === selectedRecordId ? pinnedRecord : null) ??
    inboxRecords[0] ??
    null
  const selectedRecordKey = selectedRecord?.id ?? null

  const refreshAttachments = useCallback(() => {
    if (!selectedRecordKey) {
      setAttachments([])
      return Promise.resolve()
    }

    return getMaintenanceAttachments(selectedRecordKey)
      .then(setAttachments)
      .catch(() => setAttachments([]))
  }, [selectedRecordKey])

  const refreshHistory = useCallback(() => {
    if (!selectedRecordKey) {
      setHistory([])
      return Promise.resolve()
    }

    return getMaintenanceHistory(selectedRecordKey)
      .then(setHistory)
      .catch(() => setHistory([]))
  }, [selectedRecordKey])

  useEffect(() => {
    if (!selectedRecordKey) {
      return
    }

    let cancelled = false

    getMaintenanceAttachments(selectedRecordKey)
      .then((items) => {
        if (!cancelled) {
          setAttachments(items)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAttachments([])
        }
      })

    getMaintenanceHistory(selectedRecordKey)
      .then((items) => {
        if (!cancelled) {
          setHistory(items)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setHistory([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedRecordKey])

  const updateFilters = useCallback(
    (changes: MaintenanceFilters) => {
      setPinnedRecord(null)
      onChangeFilters(
        cleanMaintenanceFilters({
          ...filters,
          ...changes,
          maintenanceType: activeType,
          page: changes.page ?? 1,
          perPage: filters.perPage ?? 20,
        })
      )
    },
    [activeType, filters, onChangeFilters]
  )

  function clearFilters() {
    setPinnedRecord(null)
    onChangeFilters({
      maintenanceType: activeType,
      page: 1,
      perPage: filters.perPage ?? 20,
    })
  }

  async function handleOpenProcessFromSchedule(schedule: MaintenanceSchedule) {
    const nextType = schedule.maintenanceType === 'corrective' ? 'corrective' : 'preventive'
    const inMemory = records.find((record) => record.maintenanceScheduleId === schedule.id) ?? null
    const targetRecord =
      inMemory ?? (onFindRecordByScheduleId ? await onFindRecordByScheduleId(schedule.id) : null)

    setActiveType(nextType)
    setActiveTab('processes')

    if (targetRecord) {
      setPinnedRecord(inMemory ? null : targetRecord)
      setSelectedRecordId(targetRecord.id)
      setActiveStage(targetRecord.currentStage ?? 'reception')
    }

    if (filters.maintenanceType !== nextType) {
      onChangeFilters(
        cleanMaintenanceFilters({
          ...filters,
          maintenanceType: nextType,
          page: 1,
          perPage: filters.perPage ?? 20,
        })
      )
    }
  }

  const openSchedulesCount =
    scheduleSummary?.open ??
    schedules.filter((schedule) =>
      ['scheduled', 'pending', 'in_progress', 'rescheduled', 'overdue'].includes(schedule.status)
    ).length

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Mantenimientos</h2>
          <p className="text-sm text-slate-400">
            Procesos por etapas, grupos de equipos y agenda de mantenimiento.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <button
              className="rounded-md border border-cyan-700 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:border-cyan-400"
              type="button"
              onClick={onCreateSchedule}
            >
              Nuevo mantenimiento
            </button>
          )}
        </div>
      </div>

      <MaintenanceTabs
        activeTab={activeTab}
        groupsCount={equipmentGroups.length}
        openSchedulesCount={openSchedulesCount}
        recordsCount={recordsMeta?.total ?? inboxRecords.length}
        onChange={setActiveTab}
      />

      <MaintenanceKpiBar
        canExport={inboxRecords.length > 0}
        metrics={metrics}
        onExportCsv={() => downloadMaintenanceCsv(inboxRecords)}
      />

      {activeTab === 'processes' && (
        <div className="grid gap-4 xl:grid-cols-[430px_minmax(0,1fr)]">
          <MaintenanceProcessInbox
            activeType={activeType}
            catalogs={catalogs}
            equipmentGroups={equipmentGroups}
            filters={filters}
            meta={recordsMeta}
            metrics={processMetrics}
            records={inboxRecords}
            selectedRecordId={selectedRecord?.id ?? null}
            status={status}
            onChangeFilters={updateFilters}
            onChangeType={(maintenanceType) => {
              setPinnedRecord(null)
              setActiveType(maintenanceType)
              onChangeFilters(
                cleanMaintenanceFilters({
                  ...filters,
                  maintenanceType,
                  page: 1,
                  perPage: filters.perPage ?? 20,
                })
              )
            }}
            onClearFilters={clearFilters}
            onPageChange={(page) => updateFilters({ page })}
            onSelect={(recordId) => {
              setPinnedRecord(null)
              setSelectedRecordId(recordId)
              const target = inboxRecords.find((record) => record.id === recordId)
              setActiveStage(target?.currentStage ?? 'reception')
            }}
          />

          <div className="min-w-0 rounded-lg border border-slate-800 bg-slate-900">
            {selectedRecord ? (
              <MaintenanceRecordDetail
                activeStage={activeStage}
                attachments={selectedRecordKey ? attachments : []}
                canClose={canClose}
                canUpdate={canUpdate}
                history={selectedRecordKey ? history : []}
                record={selectedRecord}
                requestConfirmation={requestConfirmation}
                onChangeStage={setActiveStage}
                onDeleteEvidence={onDeleteEvidence}
                onRefreshAttachments={refreshAttachments}
                onRefreshHistory={refreshHistory}
                onUpdateClosure={onUpdateClosure}
                onUpdateExecution={onUpdateExecution}
                onUpdateReception={onUpdateReception}
                onUploadEvidence={onUploadEvidence}
              />
            ) : (
              <ProcessDetailEmptyState activeType={activeType} />
            )}
          </div>
        </div>
      )}

      {activeTab === 'groups' && (
        <EquipmentGroupsPanel
          activeGroupId={filters.equipmentGroupId}
          canCreateSchedule={canCreate}
          canManageGroups={canManageGroups}
          equipment={equipment}
          equipmentGroups={equipmentGroups}
          records={records}
          requestConfirmation={requestConfirmation}
          onCreateGroup={onCreateGroup}
          onDeleteGroup={onDeleteGroup}
          onScheduleGroup={onScheduleGroup}
          onUpdateGroup={onUpdateGroup}
        />
      )}

      {activeTab === 'schedule' && (
        <MaintenanceScheduleBoard
          canClose={canClose}
          canCreate={canCreate}
          canUpdate={canUpdate}
          catalogs={catalogs}
          filters={scheduleFilters}
          meta={schedulesMeta}
          schedules={schedules}
          status={status}
          summary={scheduleSummary}
          onCancel={onCancel}
          onChangeFilters={onChangeScheduleFilters}
          onCreateSchedule={onCreateSchedule}
          onFinish={onFinish}
          onMarkPending={onMarkPending}
          onOpenProcess={(schedule) => {
            void handleOpenProcessFromSchedule(schedule)
          }}
          onReschedule={onReschedule}
          onStart={onStart}
        />
      )}
    </section>
  )
}
