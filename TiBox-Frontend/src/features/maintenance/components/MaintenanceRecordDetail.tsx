import type { ConfirmAction } from '@/app/hooks/useConfirmAction'
import { formatDate } from '@/shared/utils/dateFormat'
import {
  failureStatusLabel,
  maintenanceStatusLabel,
  maintenanceTypeLabel,
  priorityLabel,
} from '@/shared/utils/enumLabels'
import { printMaintenanceReport } from '../utils/maintenanceReportPrint'
import type {
  MaintenanceAttachment,
  MaintenanceHistoryItem,
  MaintenanceRecord,
  MaintenanceStage,
} from '../types'
import {
  buildHistoryChanges,
  completedStageCount,
  historyActionLabel,
  MAINTENANCE_STAGES,
  stageLabel,
  stageWorkSummary,
  type StagePayload,
} from '../utils/maintenanceProcessUtils'
import { MaintenanceEvidencePanel } from './MaintenanceEvidencePanel'
import {
  ClosureStageForm,
  ExecutionStageForm,
  ReceptionStageForm,
} from './MaintenanceStageForms'

type MaintenanceRecordDetailProps = {
  activeStage: MaintenanceStage
  attachments: MaintenanceAttachment[]
  canClose: boolean
  canUpdate: boolean
  history: MaintenanceHistoryItem[]
  onChangeStage: (stage: MaintenanceStage) => void
  onDeleteEvidence: (recordId: string, attachmentId: string) => Promise<void>
  onRefreshAttachments: () => Promise<unknown>
  onRefreshHistory: () => Promise<unknown>
  onUpdateClosure: (recordId: string, payload: StagePayload) => Promise<void>
  onUpdateExecution: (recordId: string, payload: StagePayload) => Promise<void>
  onUpdateReception: (recordId: string, payload: StagePayload) => Promise<void>
  onUploadEvidence: (recordId: string, stage: MaintenanceStage, file: File) => Promise<unknown>
  record: MaintenanceRecord
  requestConfirmation: (action: ConfirmAction) => void
}

export function MaintenanceRecordDetail({
  activeStage,
  attachments,
  canClose,
  canUpdate,
  history,
  onChangeStage,
  onDeleteEvidence,
  onRefreshAttachments,
  onRefreshHistory,
  onUpdateClosure,
  onUpdateExecution,
  onUpdateReception,
  onUploadEvidence,
  record,
  requestConfirmation,
}: MaintenanceRecordDetailProps) {
  const isLocked = record.status === 'completed' || record.status === 'cancelled'
  const canEditStage = canUpdate && !isLocked
  const canCloseStage = canClose && !isLocked

  async function saveReception(payload: StagePayload) {
    await onUpdateReception(record.id, payload)
    await onRefreshHistory()
  }

  async function saveExecution(payload: StagePayload) {
    await onUpdateExecution(record.id, payload)
    await onRefreshHistory()
  }

  async function saveClosure(payload: StagePayload) {
    await onUpdateClosure(record.id, payload)
    await onRefreshHistory()
  }

  return (
    <div className="min-w-0">
      <div className="border-b border-slate-800 p-5">
        <div className="grid gap-4 2xl:grid-cols-[minmax(0,1fr)_minmax(600px,auto)]">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs uppercase tracking-wide text-cyan-300">
                Proceso seleccionado / {maintenanceTypeLabel(record.maintenanceType)}
              </p>
              <button
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400 hover:text-white"
                type="button"
                onClick={() => printMaintenanceReport(record, attachments)}
              >
                Imprimir acta / PDF
              </button>
            </div>
            <h3 className="mt-1 text-xl font-semibold text-white">
              {record.equipment?.internalCode ?? 'Mantenimiento'} / {record.equipment?.type ?? 'Equipo'}
            </h3>
            <p className="text-sm text-slate-400">
              {record.equipment?.headquarter?.name ?? 'Sin sede'} / {record.equipment?.location?.area ?? 'Sin ubicacion'}
            </p>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3 xl:grid-cols-5">
            <Metric label="Estado" value={maintenanceStatusLabel(record.status)} />
            <Metric label="Prioridad" value={priorityLabel(record.priority)} />
            <Metric label="Programado" value={formatDate(record.scheduledDate ?? record.performedAt)} />
            <Metric label="Recepcion real" value={formatDate(record.receivedAt)} />
            <Metric label="Cierre real" value={formatDate(record.closedAt ?? record.performedAt)} />
          </div>
        </div>
        <div className="mt-5">
          <StageStepper activeStage={activeStage} record={record} onChangeStage={onChangeStage} />
          <div className="mt-3">
            <ProgressLine record={record} compact />
          </div>
        </div>
      </div>

      <div className="grid min-h-[560px] gap-0 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="p-5">
          <div className="mb-4 rounded-md border border-slate-800 bg-slate-950 px-4 py-3">
            <p className="text-xs font-medium uppercase text-slate-500">Etapa activa</p>
            <h4 className="mt-1 text-base font-semibold text-white">{stageLabel(activeStage)}</h4>
            <p className="mt-1 text-sm text-slate-400">{stageWorkSummary(activeStage)}</p>
          </div>

          {isLocked && (
            <p className="mb-4 rounded-md border border-amber-800/60 bg-amber-950/30 px-4 py-2.5 text-sm text-amber-200">
              {record.status === 'cancelled'
                ? 'Proceso cancelado — modo solo lectura.'
                : 'Proceso cerrado — modo solo lectura.'}
            </p>
          )}

          {activeStage === 'reception' && (
            <ReceptionStageForm
              key={`reception-${record.id}`}
              disabled={!canEditStage}
              record={record}
              onSubmit={saveReception}
            />
          )}
          {activeStage === 'execution' && (
            <ExecutionStageForm
              key={`execution-${record.id}`}
              disabled={!canEditStage}
              record={record}
              onSubmit={saveExecution}
            />
          )}
          {activeStage === 'closure' && (
            <ClosureStageForm
              key={`closure-${record.id}`}
              disabled={!canCloseStage}
              record={record}
              onSubmit={saveClosure}
            />
          )}

          <MaintenanceEvidencePanel
            activeStage={activeStage}
            attachments={attachments}
            canManage={canEditStage}
            isLocked={isLocked}
            recordId={record.id}
            requestConfirmation={requestConfirmation}
            onDeleteEvidence={onDeleteEvidence}
            onRefresh={onRefreshAttachments}
            onUploadEvidence={onUploadEvidence}
          />

          {record.failureReports && record.failureReports.length > 0 && (
            <section className="mt-6 rounded-lg border border-amber-800/60 bg-amber-950/20 p-4">
              <h4 className="text-sm font-semibold text-amber-100">Fallas reportadas vinculadas</h4>
              <p className="mt-1 text-xs text-slate-400">
                Al cerrar este mantenimiento se resolveran automaticamente las fallas abiertas asociadas.
              </p>
              <div className="mt-3 space-y-2">
                {record.failureReports.map((report) => (
                  <div
                    className="rounded-md border border-amber-900/50 bg-slate-950 px-3 py-2 text-sm"
                    key={report.id}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-white">{report.title}</span>
                      <span className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
                        {failureStatusLabel(report.status)} · {priorityLabel(report.priority)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{report.description}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <HistoryPanel history={history} />
      </div>
    </div>
  )
}

export function ProcessDetailEmptyState({
  activeType,
}: {
  activeType: 'preventive' | 'corrective'
}) {
  return (
    <div className="flex min-h-[560px] items-center justify-center p-8 text-center">
      <div>
        <h3 className="text-base font-semibold text-white">Sin proceso seleccionado</h3>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          No hay mantenimientos {maintenanceTypeLabel(activeType).toLowerCase()}s para los filtros seleccionados.
        </p>
      </div>
    </div>
  )
}

function StageStepper({
  activeStage,
  onChangeStage,
  record,
}: {
  activeStage: MaintenanceStage
  onChangeStage: (stage: MaintenanceStage) => void
  record: MaintenanceRecord
}) {
  const completed = completedStageCount(record)

  return (
    <div className="grid gap-2 md:grid-cols-3">
      {MAINTENANCE_STAGES.map((stage, index) => {
        const isComplete = index < completed
        const isActive = activeStage === stage.key

        return (
          <button
            className={`rounded-md border px-3 py-3 text-left transition ${
              isActive
                ? 'border-cyan-500 bg-cyan-500/10 text-cyan-100'
                : isComplete
                  ? 'border-cyan-800 bg-slate-950 text-slate-100 hover:border-cyan-600'
                  : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-600'
            }`}
            key={stage.key}
            type="button"
            onClick={() => onChangeStage(stage.key)}
          >
            <span className="text-[11px] uppercase text-slate-500">Paso {index + 1}</span>
            <span className="mt-1 block text-sm font-medium">{stage.label}</span>
            <span className="mt-1 block text-xs text-slate-500">
              {isComplete ? 'Con datos' : isActive ? 'En edicion' : 'Pendiente'}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function HistoryPanel({ history }: { history: MaintenanceHistoryItem[] }) {
  return (
    <aside className="border-t border-slate-800 p-5 lg:border-l lg:border-t-0">
      <h4 className="text-sm font-semibold text-white">Historial</h4>
      <div className="mt-4 space-y-3">
        {history.map((item) => {
          const changes = buildHistoryChanges(item)

          return (
            <div className="rounded-md border border-slate-800 bg-slate-950 p-3" key={item.id}>
              <p className="text-sm font-medium text-slate-200">{historyActionLabel(item.action)}</p>
              <p className="text-xs text-slate-500">
                {item.user?.name ?? 'Sistema'} / {formatDate(item.createdAt)}
              </p>
              {changes.length > 0 && (
                <ul className="mt-2 space-y-1 border-t border-slate-800/80 pt-2 text-xs">
                  {changes.map((change) => (
                    <li className="text-slate-400" key={change.field}>
                      <span className="text-slate-500">{change.label}: </span>
                      {change.from !== null ? (
                        <>
                          <span className="line-through opacity-75">{change.from}</span>
                          <span className="mx-1 text-slate-500">→</span>
                          <span className="text-slate-200">{change.to ?? 'Vacio'}</span>
                        </>
                      ) : (
                        <span className="text-slate-200">{change.to}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
        {history.length === 0 && <p className="text-sm text-slate-500">Sin cambios registrados.</p>}
      </div>
    </aside>
  )
}

function ProgressLine({ compact = false, record }: { compact?: boolean; record: MaintenanceRecord }) {
  const completed = completedStageCount(record)

  return (
    <div className={compact ? 'mt-3' : ''}>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-cyan-400 transition-all"
          style={{ width: `${(completed / MAINTENANCE_STAGES.length) * 100}%` }}
        />
      </div>
      {!compact && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {MAINTENANCE_STAGES.map((stage, index) => (
            <div
              className={`rounded-md border px-3 py-2 text-center text-xs ${
                index < completed
                  ? 'border-cyan-700 bg-cyan-500/10 text-cyan-100'
                  : 'border-slate-800 text-slate-500'
              }`}
              key={stage.key}
            >
              {stage.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="truncate text-sm text-slate-100">{value}</p>
    </div>
  )
}
