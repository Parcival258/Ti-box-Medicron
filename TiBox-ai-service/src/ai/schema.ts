import { z } from 'zod'

export const TicketExtractionZodSchema = z.object({
  transcript: z.string().min(1),
  title: z.string().min(2).max(200),
  problemSummary: z.string().min(2),
  resolutionSummary: z.string().nullable().default(null),
  categorySlug: z.string().nullable().default(null),
  subtypeSlug: z.string().nullable().default(null),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  suggestedStatus: z.enum(['resolved', 'in_progress', 'open']).default('resolved'),
  durationMinutes: z.number().min(0).max(10080).nullable().default(null),
  headquarterName: z.string().nullable().default(null),
  locationHint: z.string().nullable().default(null),
  equipmentHint: z.string().nullable().default(null),
  requesterName: z.string().nullable().default(null),
  confidence: z.number().min(0).max(1).default(0.85),
})

export type TicketExtraction = z.infer<typeof TicketExtractionZodSchema>

export const ticketExtractionJsonSchema = {
  type: 'object',
  properties: {
    transcript: {
      type: 'string',
      description: 'Transcripción limpia y fiel del audio o texto en español.',
    },
    title: {
      type: 'string',
      description: 'Título corto y claro del caso atendido (máximo 120 caracteres).',
    },
    problemSummary: {
      type: 'string',
      description: 'Descripción concreta del problema o solicitud reportada.',
    },
    resolutionSummary: {
      type: ['string', 'null'],
      description: 'Acción o solución aplicada por el técnico, o null si aún no se resuelve.',
    },
    categorySlug: {
      type: ['string', 'null'],
      description: 'Slug exacto de la categoría más adecuada del catálogo proporcionado.',
    },
    subtypeSlug: {
      type: ['string', 'null'],
      description: 'Slug exacto del subtipo más adecuado perteneciente a la categoría elegida.',
    },
    priority: {
      type: 'string',
      enum: ['low', 'medium', 'high', 'critical'],
      description: 'Prioridad estimada del incidente.',
    },
    suggestedStatus: {
      type: 'string',
      enum: ['resolved', 'in_progress', 'open'],
      description: 'resolved si ya quedó solucionado, in_progress u open si quedó pendiente.',
    },
    durationMinutes: {
      type: ['number', 'null'],
      description: 'Minutos dedicados mencionados en el relato, o null si no se mencionan.',
    },
    headquarterName: {
      type: ['string', 'null'],
      description: 'Nombre de la sede mencionada si coincide con el catálogo, o null.',
    },
    locationHint: {
      type: ['string', 'null'],
      description: 'Área, consultorio, piso u oficina mencionada, o null.',
    },
    equipmentHint: {
      type: ['string', 'null'],
      description: 'Código interno, placa, serial o referencia de equipo mencionado, o null.',
    },
    requesterName: {
      type: ['string', 'null'],
      description: 'Nombre del usuario o solicitante atendido, o null.',
    },
    confidence: {
      type: 'number',
      description: 'Nivel de confianza de la extracción entre 0 y 1.',
    },
  },
  required: [
    'transcript',
    'title',
    'problemSummary',
    'resolutionSummary',
    'categorySlug',
    'subtypeSlug',
    'priority',
    'suggestedStatus',
    'durationMinutes',
    'headquarterName',
    'locationHint',
    'equipmentHint',
    'requesterName',
    'confidence',
  ],
} as const

export type CatalogContext = {
  categories?: Array<{
    name: string
    slug: string
    subtypes?: Array<{ name: string; slug: string }>
  }>
  equipment?: Array<{
    assetTag?: string | null
    brand?: string | null
    internalCode: string
    model?: string | null
    type: string
  }>
  headquarters?: Array<{ name: string }>
  locations?: Array<{
    area?: string | null
    floor?: string | null
    office?: string | null
  }>
  users?: Array<{ department?: string | null; name: string }>
}

export type AnalyzeResult = {
  extracted: TicketExtraction
  fallbackReason?: string | null
  fallbackUsed: boolean
  latencyMs: number
  providerUsed: string
  transcript: string
}
