import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { useEscapeKey } from '@/shared/hooks/useEscapeKey'
import { ErrorNotice } from '@/shared/ui'
import { formatDateTime } from '@/shared/utils/dateFormat'
import { useEffect, useRef, useState } from 'react'
import {
  confirmSupportTicket,
  createSupportTicketFromText,
  createSupportTicketFromVoice,
} from '../services/supportService'
import type { SupportCategory, SupportTicket, VoiceAnalyzeResponse } from '../types'
import {
  dateTimeLocalInputToIso,
  isoToDateTimeLocalInput,
} from '../utils/supportDateTime'

type VoiceTicketModalProps = {
  catalogs: EquipmentCatalogs | null
  categories: SupportCategory[]
  isOpen: boolean
  onClose: () => void
  onCompleted: (message: string, ticket?: SupportTicket) => void
}

export function VoiceTicketModal(props: VoiceTicketModalProps) {
  if (!props.isOpen) return null
  return <VoiceTicketDialog {...props} />
}

function VoiceTicketDialog({
  catalogs,
  categories,
  isOpen,
  onClose,
  onCompleted,
}: VoiceTicketModalProps) {
  const [recording, setRecording] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [processing, setProcessing] = useState(false)
  const [quickBatchMode, setQuickBatchMode] = useState(false)
  const [quickText, setQuickText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [draftResult, setDraftResult] = useState<VoiceAnalyzeResponse | null>(null)

  // Editable confirmation state
  const [title, setTitle] = useState('')
  const [problemSummary, setProblemSummary] = useState('')
  const [resolutionSummary, setResolutionSummary] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [subtypeId, setSubtypeId] = useState('')
  const [headquarterId, setHeadquarterId] = useState('')
  const [durationMinutes, setDurationMinutes] = useState('')
  const [occurredAt, setOccurredAt] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const timerRef = useRef<number | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEscapeKey(isOpen && !processing && !recording, onClose)

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop()
        }
        streamRef.current = null
      }
    }
  }, [])

  function cleanupMedia() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop()
      }
      streamRef.current = null
    }
    setRecording(false)
  }

  function applyResultToForm(result: VoiceAnalyzeResponse) {
    setDraftResult(result)
    setTitle(result.ticket.title)
    setProblemSummary(result.ticket.problemSummary)
    setResolutionSummary(result.ticket.resolutionSummary ?? '')
    setCategoryId(result.ticket.categoryId ?? '')
    setSubtypeId(result.ticket.subtypeId ?? '')
    setHeadquarterId(result.ticket.headquarterId ?? '')
    setDurationMinutes(
      result.ticket.durationMinutes !== null && result.ticket.durationMinutes !== undefined
        ? String(result.ticket.durationMinutes)
        : ''
    )
    setOccurredAt(isoToDateTimeLocalInput(result.ticket.occurredAt))
  }

  async function processAudioBlob(blob: Blob, fileName: string) {
    setProcessing(true)
    setError(null)
    try {
      const result = await createSupportTicketFromVoice(blob, fileName)
      if (quickBatchMode) {
        onCompleted(
          `Borrador #${result.ticket.ticketNumber} guardado en bandeja`,
          result.ticket
        )
        onClose()
        return
      }
      applyResultToForm(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la nota de voz')
    } finally {
      setProcessing(false)
    }
  }

  async function startRecording() {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Tu navegador no soporta grabación directa. Puedes subir un archivo de audio o dictar texto.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : ''

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream)

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data)
      }

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm'
        const blob = new Blob(chunksRef.current, { type: mimeType })
        cleanupMedia()
        if (blob.size > 0) {
          const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm'
          void processAudioBlob(blob, `nota-voz.${ext}`)
        }
      }

      recorderRef.current = recorder
      recorder.start()
      setSeconds(0)
      setRecording(true)
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    } catch {
      setError('No se concedió permiso de micrófono. Puedes adjuntar un archivo de audio o usar texto.')
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
  }

  async function handleAnalyzeText() {
    if (!quickText.trim()) return
    setProcessing(true)
    setError(null)
    try {
      const result = await createSupportTicketFromText(quickText.trim(), true)
      if (quickBatchMode) {
        onCompleted(`Borrador #${result.ticket.ticketNumber} guardado en bandeja`, result.ticket)
        onClose()
        return
      }
      applyResultToForm(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo analizar el texto')
    } finally {
      setProcessing(false)
    }
  }

  async function handleConfirm(status: 'resolved' | 'open') {
    if (!draftResult) return
    setProcessing(true)
    setError(null)
    try {
      const updated = await confirmSupportTicket(draftResult.ticket.id, {
        title: title.trim(),
        problemSummary: problemSummary.trim(),
        resolutionSummary: resolutionSummary.trim() || null,
        categoryId: categoryId || null,
        subtypeId: subtypeId || null,
        headquarterId: headquarterId || null,
        durationMinutes: durationMinutes ? Number(durationMinutes) : null,
        occurredAt: dateTimeLocalInputToIso(occurredAt),
        status,
      })
      onCompleted(
        status === 'resolved'
          ? `Caso #${updated.ticketNumber} confirmado y cerrado`
          : `Caso #${updated.ticketNumber} guardado como abierto`,
        updated
      )
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo confirmar el caso')
    } finally {
      setProcessing(false)
    }
  }

  if (!isOpen) return null

  const selectedCategory = categories.find((c) => c.id === categoryId)
  const subtypes = selectedCategory?.subtypes ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-cyan-300">
              Asistente de voz IA
            </p>
            <h3 className="text-base font-semibold text-white">
              {draftResult
                ? `Confirmar borrador #${draftResult.ticket.ticketNumber}`
                : 'Registrar caso por nota de voz'}
            </h3>
          </div>
          <button
            className="rounded-md px-2 py-1 text-sm text-slate-400 hover:text-white"
            disabled={processing}
            type="button"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

          {!draftResult ? (
            <>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-center">
                <p className="text-xs text-slate-400">
                  Cuenta qué atendiste, dónde, si lo resolviste, cuánto tardaste y (opcional) cuándo
                  lo realizaste (ej. “hoy a las 9:30 am” o “ayer a las 3 pm”; si lo omites, se usará
                  la hora de envío del mensaje). Ejemplo:{' '}
                  <em>
                    “Atendí hoy a las 9:30 en sede norte facturación, la impresora térmica no
                    imprimía, reinstalé el driver y quedó lista en 15 minutos.”
                  </em>
                </p>

                <div className="mt-4 flex flex-col items-center gap-3">
                  {recording ? (
                    <button
                      className="flex h-16 w-16 animate-pulse items-center justify-center rounded-full bg-rose-500 text-2xl text-white shadow-lg shadow-rose-500/30"
                      type="button"
                      onClick={stopRecording}
                    >
                      ■
                    </button>
                  ) : (
                    <button
                      className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500 text-2xl text-slate-950 shadow-lg shadow-cyan-500/25 hover:bg-cyan-400 disabled:opacity-50"
                      disabled={processing}
                      type="button"
                      onClick={() => void startRecording()}
                    >
                      🎙️
                    </button>
                  )}

                  <p className="text-xs font-medium text-slate-200">
                    {processing
                      ? 'Transcribiendo y clasificando con IA...'
                      : recording
                        ? `Grabando... ${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')} (pulsa ■ para enviar)`
                        : 'Pulsa el micrófono para grabar'}
                  </p>
                </div>

                <label className="mt-4 inline-flex items-center gap-2 text-xs text-slate-300">
                  <input
                    checked={quickBatchMode}
                    type="checkbox"
                    onChange={(e) => setQuickBatchMode(e.target.checked)}
                  />
                  Modo rápido: enviar directo a bandeja de borradores sin pausar a revisar
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs">
                <span className="text-slate-400">¿Grabaste el audio fuera de TiBox?</span>
                <label className="cursor-pointer rounded border border-slate-700 px-3 py-1.5 font-medium text-slate-200 hover:border-cyan-500">
                  Subir archivo de audio
                  <input
                    accept="audio/*,.ogg,.webm,.mp3,.wav,.m4a"
                    className="hidden"
                    disabled={processing}
                    type="file"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void processAudioBlob(file, file.name)
                    }}
                  />
                </label>
              </div>

              <div className="space-y-2 border-t border-slate-800 pt-3">
                <label className="block text-xs font-medium text-slate-300">
                  O escribe un relato rápido para que la IA lo clasifique
                </label>
                <div className="flex gap-2">
                  <input
                    className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    placeholder="Ej. Restablecí clave de acceso a la Dra. Pérez en consulta externa, 10 min."
                    value={quickText}
                    onChange={(e) => setQuickText(e.target.value)}
                  />
                  <button
                    className="rounded-md border border-cyan-600 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-950/40 disabled:opacity-50"
                    disabled={processing || quickText.trim().length < 5}
                    type="button"
                    onClick={() => void handleAnalyzeText()}
                  >
                    Clasificar
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="rounded-md border border-slate-800 bg-slate-950/60 p-3">
                <div className="flex items-center justify-between text-[11px] text-cyan-300">
                  <span>Transcripción detectada</span>
                  <span>Motor: {draftResult.analysis.providerUsed}</span>
                </div>
                <p className="mt-1 italic text-slate-300">“{draftResult.analysis.transcript}”</p>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-300">Título</label>
                <input
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-slate-300">Categoría</label>
                  <select
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value)
                      setSubtypeId('')
                    }}
                  >
                    <option value="">Sin categoría</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-300">Subtipo</label>
                  <select
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                    disabled={!categoryId}
                    value={subtypeId}
                    onChange={(e) => setSubtypeId(e.target.value)}
                  >
                    <option value="">General</option>
                    {subtypes.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-300">Sede</label>
                  <select
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                    value={headquarterId}
                    onChange={(e) => setHeadquarterId(e.target.value)}
                  >
                    <option value="">Sin sede</option>
                    {(catalogs?.headquarters ?? []).map((hq) => (
                      <option key={hq.id} value={hq.id}>
                        {hq.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-slate-300">Duración (min)</label>
                  <input
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                    min={0}
                    type="number"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-medium text-slate-300">
                    Fecha y hora del soporte
                  </label>
                  <input
                    aria-label="Fecha y hora del soporte"
                    className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-white"
                    type="datetime-local"
                    value={occurredAt}
                    onChange={(e) => setOccurredAt(e.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Registrado: {formatDateTime(draftResult.ticket.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-300">Problema</label>
                <textarea
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  rows={2}
                  value={problemSummary}
                  onChange={(e) => setProblemSummary(e.target.value)}
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-300">Solución</label>
                <textarea
                  className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-white"
                  rows={2}
                  value={resolutionSummary}
                  onChange={(e) => setResolutionSummary(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-800 pt-3">
                <button
                  className="rounded-md border border-slate-700 px-3 py-2 text-slate-300"
                  disabled={processing}
                  type="button"
                  onClick={() => {
                    onCompleted(
                      `Borrador #${draftResult.ticket.ticketNumber} guardado en bandeja`,
                      draftResult.ticket
                    )
                    onClose()
                  }}
                >
                  Dejar en borrador
                </button>
                <button
                  className="rounded-md border border-cyan-600 px-3 py-2 font-medium text-cyan-200 hover:bg-cyan-950/40"
                  disabled={processing}
                  type="button"
                  onClick={() => void handleConfirm('open')}
                >
                  Guardar abierto
                </button>
                <button
                  className="rounded-md bg-emerald-500 px-4 py-2 font-semibold text-slate-950 hover:bg-emerald-400"
                  disabled={processing}
                  type="button"
                  onClick={() => void handleConfirm('resolved')}
                >
                  ✅ Confirmar y cerrar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
