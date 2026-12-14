import { formatDate } from '@/shared/utils/dateFormat'
import {
  maintenanceStatusLabel,
  maintenanceTypeLabel,
  priorityLabel,
} from '@/shared/utils/enumLabels'
import type { MaintenanceRecord } from '../types'
import { currentStageLabel } from './maintenanceProcessUtils'

export function downloadMaintenanceCsv(records: MaintenanceRecord[]) {
  const headers = [
    'Codigo equipo',
    'Tipo equipo',
    'Sede',
    'Tipo mantenimiento',
    'Estado',
    'Etapa',
    'Prioridad',
    'Tecnico',
    'Fecha programada',
    'Fecha recepcion',
    'Fecha cierre',
    'Descripcion',
    'Diagnostico',
    'Acciones realizadas',
    'Componentes utilizados',
    'Costo componentes',
    'Costo servicio',
    'Costo total',
    'Destino final',
    'Recibido por',
    'Proximo mantenimiento',
  ]

  const rows = records.map((record) => {
    const componentsCost = Number(record.componentsCost ?? 0)
    const serviceCost = Number(record.cost ?? 0)
    const totalCost = componentsCost + serviceCost

    return [
      record.equipment?.internalCode,
      record.equipment?.type,
      record.equipment?.headquarter?.name,
      maintenanceTypeLabel(record.maintenanceType),
      maintenanceStatusLabel(record.status),
      currentStageLabel(record),
      priorityLabel(record.priority),
      record.performer?.name,
      formatDate(record.scheduledDate, ''),
      formatDate(record.receivedAt, ''),
      formatDate(record.closedAt ?? record.performedAt, ''),
      record.description,
      record.diagnosis,
      record.actionsTaken,
      record.componentsUsed ?? record.partsReplaced,
      componentsCost,
      serviceCost,
      totalCost,
      record.finalDestination,
      record.receivedByName,
      formatDate(record.nextMaintenanceAt, ''),
    ]
  })

  const csv = [headers, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `mantenimientos-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.URL.revokeObjectURL(url)
}

function csvCell(value: string | number | null | undefined) {
  const text = value === null || value === undefined ? '' : String(value)
  const neutralized = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${neutralized.replace(/"/g, '""')}"`
}
