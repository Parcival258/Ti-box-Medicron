import vine from '@vinejs/vine'

export const supportTicketPriorities = ['low', 'medium', 'high', 'critical'] as const
export const supportTicketStatuses = ['draft', 'open', 'in_progress', 'resolved', 'discarded'] as const
export const supportTicketSources = ['manual', 'voice_pwa', 'telegram_voice', 'telegram_text'] as const
export const supportReportPeriods = ['month', 'quarter', 'year', 'custom'] as const

export const createSupportCategoryValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(120),
  slug: vine.string().trim().minLength(2).maxLength(120).optional(),
  description: vine.string().trim().maxLength(500).nullable().optional(),
  color: vine.string().trim().maxLength(30).nullable().optional(),
  isActive: vine.boolean().optional(),
  sortOrder: vine.number().min(0).max(999).optional(),
})

export const updateSupportCategoryValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(120).optional(),
  slug: vine.string().trim().minLength(2).maxLength(120).optional(),
  description: vine.string().trim().maxLength(500).nullable().optional(),
  color: vine.string().trim().maxLength(30).nullable().optional(),
  isActive: vine.boolean().optional(),
  sortOrder: vine.number().min(0).max(999).optional(),
})

export const createSupportSubtypeValidator = vine.create({
  categoryId: vine.string().uuid(),
  name: vine.string().trim().minLength(2).maxLength(150),
  slug: vine.string().trim().minLength(2).maxLength(150).optional(),
  description: vine.string().trim().maxLength(500).nullable().optional(),
  defaultPriority: vine.enum(supportTicketPriorities).optional(),
  isActive: vine.boolean().optional(),
  sortOrder: vine.number().min(0).max(999).optional(),
})

export const updateSupportSubtypeValidator = vine.create({
  categoryId: vine.string().uuid().optional(),
  name: vine.string().trim().minLength(2).maxLength(150).optional(),
  slug: vine.string().trim().minLength(2).maxLength(150).optional(),
  description: vine.string().trim().maxLength(500).nullable().optional(),
  defaultPriority: vine.enum(supportTicketPriorities).optional(),
  isActive: vine.boolean().optional(),
  sortOrder: vine.number().min(0).max(999).optional(),
})

export const listSupportTicketsValidator = vine.create({
  search: vine.string().trim().maxLength(150).optional(),
  status: vine.enum(supportTicketStatuses).optional(),
  priority: vine.enum(supportTicketPriorities).optional(),
  source: vine.enum(supportTicketSources).optional(),
  categoryId: vine.string().uuid().optional(),
  subtypeId: vine.string().uuid().optional(),
  headquarterId: vine.string().uuid().optional(),
  locationId: vine.string().uuid().optional(),
  equipmentId: vine.string().uuid().optional(),
  handledBy: vine.string().uuid().optional(),
  from: vine.string().trim().optional(),
  to: vine.string().trim().optional(),
  includeDiscarded: vine.boolean().optional(),
  page: vine.number().min(1).optional(),
  perPage: vine.number().min(1).max(100).optional(),
})

export const createSupportTicketValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(200),
  problemSummary: vine.string().trim().minLength(3).maxLength(4000),
  resolutionSummary: vine.string().trim().maxLength(4000).nullable().optional(),
  categoryId: vine.string().uuid().nullable().optional(),
  subtypeId: vine.string().uuid().nullable().optional(),
  priority: vine.enum(supportTicketPriorities).optional(),
  status: vine.enum(supportTicketStatuses).optional(),
  source: vine.enum(supportTicketSources).optional(),
  headquarterId: vine.string().uuid().nullable().optional(),
  locationId: vine.string().uuid().nullable().optional(),
  equipmentId: vine.string().uuid().nullable().optional(),
  requesterUserId: vine.string().uuid().nullable().optional(),
  requesterName: vine.string().trim().maxLength(150).nullable().optional(),
  handledBy: vine.string().uuid().nullable().optional(),
  durationMinutes: vine.number().min(0).max(10080).nullable().optional(),
  occurredAt: vine.string().trim().nullable().optional(),
  resolvedAt: vine.string().trim().nullable().optional(),
})

export const updateSupportTicketValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(200).optional(),
  problemSummary: vine.string().trim().minLength(3).maxLength(4000).optional(),
  resolutionSummary: vine.string().trim().maxLength(4000).nullable().optional(),
  categoryId: vine.string().uuid().nullable().optional(),
  subtypeId: vine.string().uuid().nullable().optional(),
  priority: vine.enum(supportTicketPriorities).optional(),
  status: vine.enum(supportTicketStatuses).optional(),
  headquarterId: vine.string().uuid().nullable().optional(),
  locationId: vine.string().uuid().nullable().optional(),
  equipmentId: vine.string().uuid().nullable().optional(),
  requesterUserId: vine.string().uuid().nullable().optional(),
  requesterName: vine.string().trim().maxLength(150).nullable().optional(),
  handledBy: vine.string().uuid().nullable().optional(),
  durationMinutes: vine.number().min(0).max(10080).nullable().optional(),
  occurredAt: vine.string().trim().nullable().optional(),
  resolvedAt: vine.string().trim().nullable().optional(),
})

export const confirmSupportTicketValidator = vine.create({
  title: vine.string().trim().minLength(3).maxLength(200).optional(),
  problemSummary: vine.string().trim().minLength(3).maxLength(4000).optional(),
  resolutionSummary: vine.string().trim().maxLength(4000).nullable().optional(),
  categoryId: vine.string().uuid().nullable().optional(),
  subtypeId: vine.string().uuid().nullable().optional(),
  priority: vine.enum(supportTicketPriorities).optional(),
  status: vine.enum(['open', 'in_progress', 'resolved'] as const).optional(),
  headquarterId: vine.string().uuid().nullable().optional(),
  locationId: vine.string().uuid().nullable().optional(),
  equipmentId: vine.string().uuid().nullable().optional(),
  requesterUserId: vine.string().uuid().nullable().optional(),
  requesterName: vine.string().trim().maxLength(150).nullable().optional(),
  handledBy: vine.string().uuid().nullable().optional(),
  durationMinutes: vine.number().min(0).max(10080).nullable().optional(),
  occurredAt: vine.string().trim().nullable().optional(),
})

export const resolveSupportTicketValidator = vine.create({
  resolutionSummary: vine.string().trim().maxLength(4000).nullable().optional(),
  durationMinutes: vine.number().min(0).max(10080).nullable().optional(),
})

export const supportFromTextValidator = vine.create({
  text: vine.string().trim().minLength(5).maxLength(4000),
  saveAsDraft: vine.boolean().optional(),
  occurredAt: vine.string().trim().nullable().optional(),
  messageSentAt: vine.string().trim().nullable().optional(),
})

export const supportDashboardQueryValidator = vine.create({
  days: vine.number().min(1).max(366).optional(),
  from: vine.string().trim().optional(),
  to: vine.string().trim().optional(),
  headquarterId: vine.string().uuid().optional(),
  handledBy: vine.string().uuid().optional(),
  categoryId: vine.string().uuid().optional(),
})

export const supportReportQueryValidator = vine.create({
  periodType: vine.enum(supportReportPeriods).optional(),
  year: vine.number().min(2020).max(2100).optional(),
  quarter: vine.number().min(1).max(4).optional(),
  month: vine.number().min(1).max(12).optional(),
  from: vine.string().trim().optional(),
  to: vine.string().trim().optional(),
  headquarterId: vine.string().uuid().optional(),
  handledBy: vine.string().uuid().optional(),
  categoryId: vine.string().uuid().optional(),
  source: vine.enum(supportTicketSources).optional(),
})

export const updateAiIntegrationConfigValidator = vine.create({
  aiMode: vine.enum(['gemini', 'local', 'auto'] as const).optional(),
  primaryProvider: vine.enum(['gemini', 'local'] as const).optional(),
  gemini: vine
    .object({
      apiKey: vine.string().trim().maxLength(300).nullable().optional(),
      model: vine.string().trim().minLength(2).maxLength(120).optional(),
      timeoutMs: vine.number().min(3000).max(120000).optional(),
    })
    .optional(),
  local: vine
    .object({
      whisperUrl: vine.string().trim().maxLength(300).optional(),
      whisperModel: vine.string().trim().minLength(1).maxLength(100).optional(),
      whisperLanguage: vine.string().trim().minLength(2).maxLength(10).optional(),
      ollamaUrl: vine.string().trim().maxLength(300).optional(),
      ollamaModel: vine.string().trim().minLength(1).maxLength(120).optional(),
      timeoutMs: vine.number().min(3000).max(180000).optional(),
    })
    .optional(),
  telegram: vine
    .object({
      enabled: vine.boolean().optional(),
      mode: vine.enum(['polling', 'webhook'] as const).optional(),
      botToken: vine.string().trim().maxLength(300).nullable().optional(),
      webhookUrl: vine.string().trim().maxLength(500).nullable().optional(),
      webhookSecret: vine.string().trim().maxLength(200).nullable().optional(),
      pollingIntervalMs: vine.number().min(1000).max(30000).optional(),
    })
    .optional(),
})

export const testAiConnectionValidator = vine.create({
  target: vine.enum(['gemini', 'whisper', 'ollama', 'telegram', 'all'] as const),
})
