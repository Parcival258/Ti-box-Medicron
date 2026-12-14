import type { MaintenanceChecklistItem } from '../types'

const computerChecklist = [
  'Limpieza interna de polvo y ventiladores',
  'Revision de pasta termica y temperaturas',
  'Verificacion de estado de disco (SMART) y espacio',
  'Actualizaciones de sistema operativo y antivirus',
  'Prueba de bateria, cargador y puertos',
  'Validacion de respaldo de informacion',
]

const printerChecklist = [
  'Limpieza de rodillos, bandeja y sensores de papel',
  'Revision de niveles de toner/tinta y cabezales',
  'Prueba de impresion y calibracion',
  'Verificacion de conectividad de red o USB',
]

const monitorChecklist = [
  'Limpieza de pantalla y carcasa',
  'Verificacion de puertos HDMI/DisplayPort/VGA',
  'Prueba de brillo, pixeles y cable de poder',
]

const networkChecklist = [
  'Limpieza de chasis, filtros y ventilacion',
  'Verificacion de fuentes de poder y LEDs de estado',
  'Respaldo de configuracion actual',
  'Revision de temperatura y enlaces activos',
]

const genericChecklist = [
  'Inspeccion fisica general y limpieza externa',
  'Verificacion de cableado y alimentacion electrica',
  'Pruebas funcionales posteriores al servicio',
  'Registro de numero de serie y placa inventario',
]

export function getChecklistTemplateForEquipment(
  equipmentType?: string | null
): MaintenanceChecklistItem[] {
  const normalized = (equipmentType ?? '').trim().toLowerCase()

  let labels = genericChecklist

  if (/laptop|portatil|computador|desktop|pc|all in one|workstation/.test(normalized)) {
    labels = computerChecklist
  } else if (/impresora|escaner|multifuncional|plotter/.test(normalized)) {
    labels = printerChecklist
  } else if (/monitor|pantalla|televisor/.test(normalized)) {
    labels = monitorChecklist
  } else if (/servidor|server|switch|router|firewall|access point|ups/.test(normalized)) {
    labels = networkChecklist
  }

  return labels.map((label, index) => ({
    checked: false,
    id: `tpl-${index + 1}`,
    label,
  }))
}
