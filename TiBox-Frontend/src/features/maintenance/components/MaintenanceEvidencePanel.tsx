import { useState, type ChangeEvent } from 'react'
import type { ConfirmAction } from '@/app/hooks/useConfirmAction'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import { formatDate } from '@/shared/utils/dateFormat'
import { maintenanceAttachmentUrl } from '../services/maintenanceService'
import type { MaintenanceAttachment, MaintenanceStage } from '../types'
import { stageLabel } from '../utils/maintenanceProcessUtils'

type MaintenanceEvidencePanelProps = {
  activeStage: MaintenanceStage
  attachments: MaintenanceAttachment[]
  canManage: boolean
  isLocked: boolean
  onDeleteEvidence: (recordId: string, attachmentId: string) => Promise<void>
  onRefresh: () => Promise<unknown>
  onUploadEvidence: (recordId: string, stage: MaintenanceStage, file: File) => Promise<unknown>
  recordId: string
  requestConfirmation: (action: ConfirmAction) => void
}

export function MaintenanceEvidencePanel({
  activeStage,
  attachments,
  canManage,
  isLocked,
  onDeleteEvidence,
  onRefresh,
  onUploadEvidence,
  recordId,
  requestConfirmation,
}: MaintenanceEvidencePanelProps) {
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'deleting' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const stageAttachments = attachments.filter((attachment) => attachment.maintenanceStage === activeStage)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]

    if (!file || !canManage) {
      return
    }

    setUploadState('uploading')
    setErrorMessage(null)

    try {
      await onUploadEvidence(recordId, activeStage, file)
      await onRefresh()
      setUploadState('idle')
      event.target.value = ''
    } catch (error) {
      setUploadState('error')
      setErrorMessage(formatApiError(error, 'No fue posible procesar la evidencia.'))
    }
  }

  function requestDelete(attachment: MaintenanceAttachment) {
    if (!canManage) {
      return
    }

    requestConfirmation({
      confirmLabel: 'Quitar evidencia',
      message: `Se eliminara "${attachment.fileName}" de la etapa ${stageLabel(activeStage)}.`,
      title: 'Confirmar retiro de evidencia',
      onConfirm: () => {
        setUploadState('deleting')
        setErrorMessage(null)
        void onDeleteEvidence(recordId, attachment.id)
          .then(() => onRefresh())
          .then(() => setUploadState('idle'))
          .catch((error) => {
            setUploadState('error')
            setErrorMessage(formatApiError(error, 'No fue posible procesar la evidencia.'))
          })
      },
    })
  }

  return (
    <section className="mt-6 rounded-lg border border-slate-800 bg-slate-950 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h4 className="text-sm font-semibold text-white">Evidencias de {stageLabel(activeStage)}</h4>
          <p className="text-xs text-slate-500">
            {isLocked
              ? 'Proceso cerrado: las evidencias quedan en solo lectura.'
              : 'Imagenes, PDF, Word o Excel asociados solo a este paso.'}
          </p>
        </div>
        {canManage && (
          <label className="inline-flex cursor-pointer items-center justify-center rounded-md border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-cyan-500">
            {uploadState === 'uploading' ? 'Cargando...' : 'Adjuntar'}
            <input
              className="sr-only"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx"
              onChange={handleFile}
            />
          </label>
        )}
      </div>
      {uploadState === 'error' && (
        <p className="mt-3 rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200">
          {errorMessage ?? 'No fue posible procesar la evidencia.'}
        </p>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {stageAttachments.map((attachment) => (
          <div
            className="flex items-center gap-2 rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm"
            key={attachment.id}
          >
            <a
              className="min-w-0 flex-1 text-slate-200 transition hover:text-cyan-200"
              href={maintenanceAttachmentUrl(recordId, attachment.id)}
              rel="noreferrer"
              target="_blank"
            >
              <span className="block truncate">{attachment.fileName}</span>
              <span className="text-xs text-slate-500">{formatDate(attachment.createdAt)}</span>
            </a>
            {canManage && (
              <button
                className="rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 transition hover:border-red-500 hover:text-red-100 disabled:opacity-50"
                disabled={uploadState === 'deleting'}
                type="button"
                onClick={() => requestDelete(attachment)}
              >
                Quitar
              </button>
            )}
          </div>
        ))}
        {stageAttachments.length === 0 && (
          <p className="text-sm text-slate-500">Sin evidencias en esta etapa.</p>
        )}
      </div>
    </section>
  )
}
