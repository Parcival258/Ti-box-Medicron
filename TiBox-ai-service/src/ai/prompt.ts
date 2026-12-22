import { formatReferenceDateTime } from './date_time.js'
import type { CatalogContext } from './schema.js'

export function buildCatalogSummary(context?: CatalogContext): string {
  if (!context) {
    return 'Sin catálogo adicional.'
  }

  const categoriesText = (context.categories ?? [])
    .map((cat) => {
      const subs = (cat.subtypes ?? [])
        .map((sub) => `${sub.slug} (${sub.name})`)
        .join(', ')
      return `- ${cat.slug} [${cat.name}]: ${subs || 'sin subtipos'}`
    })
    .join('\n')

  const hqText = (context.headquarters ?? []).map((hq) => hq.name).join(', ')

  const locationsText = (context.locations ?? [])
    .slice(0, 60)
    .map((loc) => [loc.area, loc.office, loc.floor].filter(Boolean).join(' / '))
    .filter(Boolean)
    .join(', ')

  const equipmentText = (context.equipment ?? [])
    .slice(0, 80)
    .map(
      (eq) =>
        `${eq.internalCode}${eq.assetTag ? `/${eq.assetTag}` : ''} (${eq.type} ${eq.brand ?? ''})`.trim()
    )
    .join(', ')

  return [
    'CATEGORÍAS Y SUBTIPOS VÁLIDOS (usa exactamente estos slugs cuando aplique):',
    categoriesText || '(ninguna)',
    hqText ? `\nSEDES: ${hqText}` : '',
    locationsText ? `\nÁREAS / UBICACIONES: ${locationsText}` : '',
    equipmentText ? `\nEQUIPOS DE REFERENCIA: ${equipmentText}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export function buildVoiceExtractionPrompt(
  context?: CatalogContext,
  referenceTime?: string
): string {
  const ref = formatReferenceDateTime(referenceTime)
  return [
    'Eres un asistente de mesa de ayuda TI para una institución de salud (TiBox Medicron).',
    'Escucha la nota de voz del técnico de soporte, transcríbela fielmente en español y extrae un JSON estructurado para registrar el caso.',
    `FECHA Y HORA DE ENVÍO DEL MENSAJE (referencia local): ${ref.humanReadable} (${ref.isoWithOffset}, zona horaria ${ref.timeZone}).`,
    'Reglas obligatorias:',
    '1. No inventes datos que no estén en el audio (usa null si no se mencionan sede, equipo, solicitante, duración o fecha/hora de realización).',
    '2. Elige categorySlug y subtypeSlug únicamente entre los slugs válidos del catálogo cuando correspondan.',
    '3. Si el técnico indica que ya lo solucionó, dejó funcionando o terminó, suggestedStatus = "resolved". Si quedó pendiente o en espera, usa "open" o "in_progress".',
    '4. Si menciona duración ("15 minutos", "media hora", "2 horas"), conviértelo a minutos enteros en durationMinutes.',
    '5. Fecha y hora de realización (occurredAt): si el técnico indica cuándo se llevó a cabo el soporte (ej. "a las 8:30 am", "esta mañana a las 10", "ayer a las 3 pm", "el lunes 15 a las 14:00", "hace 2 horas"), calcula la fecha/hora exacta relativa a la fecha y hora de envío del mensaje y devuélvela en formato ISO-8601 con el mismo desplazamiento horario (ej. YYYY-MM-DDTHH:mm:00-05:00). Si solo menciona el día/fecha sin hora (ej. "ayer"), usa esa fecha con la hora y minuto de envío del mensaje. Si NO menciona fecha ni hora de realización, devuelve occurredAt = null (el sistema usará automáticamente la fecha y hora de envío del mensaje).',
    '6. Responde ÚNICAMENTE con el objeto JSON válido acorde al esquema.',
    '',
    buildCatalogSummary(context),
  ].join('\n')
}

export function buildTextExtractionPrompt(
  inputText: string,
  context?: CatalogContext,
  referenceTime?: string
): string {
  const ref = formatReferenceDateTime(referenceTime)
  return [
    'Eres un asistente de mesa de ayuda TI para una institución de salud (TiBox Medicron).',
    'Analiza el siguiente relato de un técnico de soporte y extrae un JSON estructurado para registrar el caso.',
    'En el campo "transcript" coloca el texto limpio corregido ortográficamente sin cambiar su sentido.',
    `FECHA Y HORA DE ENVÍO DEL MENSAJE (referencia local): ${ref.humanReadable} (${ref.isoWithOffset}, zona horaria ${ref.timeZone}).`,
    'Reglas obligatorias:',
    '1. No inventes datos no mencionados (usa null si faltan sede, equipo, solicitante, duración o fecha/hora de realización).',
    '2. Elige categorySlug y subtypeSlug únicamente entre los slugs válidos del catálogo cuando correspondan.',
    '3. Si ya quedó solucionado, suggestedStatus = "resolved"; de lo contrario "open" o "in_progress".',
    '4. Fecha y hora de realización (occurredAt): si el técnico indica cuándo se llevó a cabo el soporte (ej. "a las 8:30 am", "esta mañana a las 10", "ayer a las 3 pm", "el lunes 15 a las 14:00", "hace 2 horas"), calcula la fecha/hora exacta relativa a la fecha y hora de envío del mensaje y devuélvela en formato ISO-8601 con el mismo desplazamiento horario (ej. YYYY-MM-DDTHH:mm:00-05:00). Si solo menciona el día/fecha sin hora (ej. "ayer"), usa esa fecha con la hora y minuto de envío del mensaje. Si NO menciona fecha ni hora de realización, devuelve occurredAt = null (el sistema usará automáticamente la fecha y hora de envío del mensaje).',
    '5. Responde ÚNICAMENTE con el objeto JSON válido.',
    '',
    buildCatalogSummary(context),
    '',
    'RELATO DEL TÉCNICO:',
    inputText,
  ].join('\n')
}

export function buildExecutiveSummaryPrompt(reportPayload: Record<string, unknown>): string {
  return [
    'Eres un coordinador de Soporte TI redactando el resumen ejecutivo para un informe trimestral o anual gerencial en español.',
    'Con base ÚNICAMENTE en los datos reales del siguiente JSON, redacta un resumen profesional de 2 a 3 párrafos breves (máximo 180 palabras):',
    '- Menciona el total de casos atendidos, tasa de resolución, promedio semanal y tiempo promedio/mediana de solución.',
    '- Destaca los principales tipos de caso con sus cifras exactas (ej. impresoras, olvido de contraseñas, etc.) y sedes/equipos con mayor demanda o reincidencia.',
    '- Cierra con 1 recomendación operativa breve basada en los datos. No inventes cifras.',
    '',
    'DATOS DEL PERIODO:',
    JSON.stringify(reportPayload),
  ].join('\n')
}
