import { formatDate } from '@/shared/utils/dateFormat'
import {
  failureStatusLabel,
  maintenanceStatusLabel,
  maintenanceTypeLabel,
  priorityLabel,
} from '@/shared/utils/enumLabels'
import type { MaintenanceAttachment, MaintenanceRecord } from '../types'

function escapeHtml(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? '' : String(value)

  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatMoneyCop(value: number) {
  return new Intl.NumberFormat('es-CO', {
    currency: 'COP',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(value)
}

export function buildMaintenanceReportHtml(
  record: MaintenanceRecord,
  attachments: MaintenanceAttachment[]
) {
  const componentsCost = Number(record.componentsCost ?? 0)
  const serviceCost = Number(record.cost ?? 0)
  const totalCost = componentsCost + serviceCost
  const checklist = record.checklist ?? []
  const failureReports = record.failureReports ?? []
  const validSignature =
    record.receivedSignatureImage &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(record.receivedSignatureImage)
      ? record.receivedSignatureImage
      : null

  const checklistHtml = checklist.length
    ? `<ul class="checklist">${checklist
        .map(
          (item) =>
            `<li><span>${item.checked ? '[X]' : '[ ]'}</span> ${escapeHtml(item.label)}</li>`
        )
        .join('')}</ul>`
    : '<p class="muted">Sin puntos de checklist registrados.</p>'

  const failuresHtml = failureReports.length
    ? `<ul>${failureReports
        .map(
          (report) =>
            `<li><strong>${escapeHtml(report.title)}</strong> (${escapeHtml(
              failureStatusLabel(report.status)
            )} · ${escapeHtml(priorityLabel(report.priority))}) — ${escapeHtml(
              report.description
            )}</li>`
        )
        .join('')}</ul>`
    : '<p class="muted">Sin fallas reportadas vinculadas.</p>'

  const attachmentsHtml = attachments.length
    ? `<ul>${attachments
        .map(
          (item) =>
            `<li>${escapeHtml(item.fileName)} (${escapeHtml(
              item.maintenanceStage ?? 'general'
            )} · ${escapeHtml(formatDate(item.createdAt))})</li>`
        )
        .join('')}</ul>`
    : '<p class="muted">Sin evidencias adjuntas.</p>'

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Acta de Mantenimiento - ${escapeHtml(record.equipment?.internalCode ?? record.id)}</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 28px; font-size: 13px; line-height: 1.45; }
      header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0e7490; padding-bottom: 12px; margin-bottom: 18px; }
      h1 { font-size: 20px; margin: 0; color: #0f172a; }
      h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .04em; color: #0e7490; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin: 18px 0 8px; }
      .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; }
      .box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; background: #f8fafc; }
      .label { font-size: 11px; color: #475569; text-transform: uppercase; }
      .val { font-weight: 600; margin-top: 2px; }
      .muted { color: #64748b; font-style: italic; }
      .checklist { list-style: none; padding-left: 0; }
      .checklist li { margin-bottom: 4px; }
      .signature-box { margin-top: 12px; border: 1px dashed #94a3b8; border-radius: 6px; padding: 12px; min-height: 90px; }
      .signature-box img { max-height: 90px; max-width: 320px; display: block; }
      @media print { body { margin: 12mm; } }
    </style>
  </head>
  <body>
    <header>
      <div>
        <h1>Acta de Mantenimiento TI — TiBox Medicron</h1>
        <div>Proceso #${escapeHtml(record.id)} · ${escapeHtml(
    maintenanceTypeLabel(record.maintenanceType)
  )}</div>
      </div>
      <div style="text-align:right">
        <div><strong>Estado:</strong> ${escapeHtml(maintenanceStatusLabel(record.status))}</div>
        <div><strong>Prioridad:</strong> ${escapeHtml(priorityLabel(record.priority))}</div>
      </div>
    </header>

    <h2>Datos del Equipo</h2>
    <div class="grid">
      <div class="box"><div class="label">Codigo interno</div><div class="val">${escapeHtml(
        record.equipment?.internalCode ?? 'Sin codigo'
      )}</div></div>
      <div class="box"><div class="label">Equipo</div><div class="val">${escapeHtml(
        [record.equipment?.type, record.equipment?.brand, record.equipment?.model]
          .filter(Boolean)
          .join(' / ') || 'Equipo'
      )}</div></div>
      <div class="box"><div class="label">Sede / Area</div><div class="val">${escapeHtml(
        [record.equipment?.headquarter?.name, record.equipment?.location?.area]
          .filter(Boolean)
          .join(' / ') || 'Sin ubicacion'
      )}</div></div>
      <div class="box"><div class="label">Tecnico asignado</div><div class="val">${escapeHtml(
        record.performer?.name ?? 'Sin asignar'
      )}</div></div>
      <div class="box"><div class="label">Programado / Recepcion</div><div class="val">${escapeHtml(
        formatDate(record.scheduledDate)
      )} / ${escapeHtml(formatDate(record.receivedAt))}</div></div>
      <div class="box"><div class="label">Cierre / Proximo mant.</div><div class="val">${escapeHtml(
        formatDate(record.closedAt ?? record.performedAt)
      )} / ${escapeHtml(formatDate(record.nextMaintenanceAt))}</div></div>
    </div>

    <h2>1. Recepcion</h2>
    <p><strong>Estado inicial:</strong> ${escapeHtml(record.initialEquipmentState ?? 'Sin registro')}</p>
    <p><strong>Observaciones de recepcion:</strong> ${escapeHtml(
      record.receptionObservations ?? 'Sin observaciones'
    )}</p>
    <p><strong>Descripcion general:</strong> ${escapeHtml(record.description ?? 'Sin descripcion')}</p>

    <h2>2. Ejecucion Tecnica y Costos</h2>
    <p><strong>Diagnostico:</strong> ${escapeHtml(record.diagnosis ?? 'Sin diagnostico')}</p>
    <p><strong>Actividades realizadas:</strong> ${escapeHtml(
      record.actionsTaken ?? 'Sin actividades'
    )}</p>
    <p><strong>Observaciones tecnicas:</strong> ${escapeHtml(
      record.technicalObservations ?? 'Sin observaciones'
    )}</p>
    <p><strong>Componentes utilizados:</strong> ${escapeHtml(
      record.componentsUsed ?? record.partsReplaced ?? 'Ninguno'
    )}</p>
    <p><strong>Software configurado:</strong> ${escapeHtml(record.softwareWork ?? 'Ninguno')}</p>
    <div class="grid">
      <div class="box"><div class="label">Costo componentes</div><div class="val">${escapeHtml(
        formatMoneyCop(componentsCost)
      )}</div></div>
      <div class="box"><div class="label">Mano de obra / servicio</div><div class="val">${escapeHtml(
        formatMoneyCop(serviceCost)
      )}</div></div>
      <div class="box" style="grid-column: span 2"><div class="label">Costo total</div><div class="val">${escapeHtml(
        formatMoneyCop(totalCost)
      )}</div></div>
    </div>

    <h2>Checklist Tecnico</h2>
    ${checklistHtml}

    <h2>Fallas Reportadas Vinculadas</h2>
    ${failuresHtml}

    <h2>Evidencias</h2>
    ${attachmentsHtml}

    <h2>3. Cierre y Entrega</h2>
    <p><strong>Estado final del equipo:</strong> ${escapeHtml(
      record.finalEquipmentState ?? 'Sin registro'
    )}</p>
    <p><strong>Destino final:</strong> ${escapeHtml(record.finalDestination ?? 'Sin definir')}</p>
    <p><strong>Recibido por:</strong> ${escapeHtml(record.receivedByName ?? 'Sin registrar')}</p>
    <div class="signature-box">
      <div class="label">Firma de conformidad</div>
      ${
        validSignature
          ? `<img src="${validSignature}" alt="Firma de recibido" />`
          : '<p class="muted">Sin firma digital registrada.</p>'
      }
    </div>
  </body>
</html>`
}

export function printMaintenanceReport(
  record: MaintenanceRecord,
  attachments: MaintenanceAttachment[]
) {
  const html = buildMaintenanceReportHtml(record, attachments)
  const popup = window.open('', '_blank', 'width=920,height=780')

  if (!popup) {
    return false
  }

  popup.document.open()
  popup.document.write(html)
  popup.document.close()
  popup.focus()
  popup.print()

  return true
}
