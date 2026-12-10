import vine from '@vinejs/vine'

export const listAuditLogsValidator = vine.create({
  action: vine.string().trim().maxLength(120).optional(),
  dateFrom: vine.date().optional(),
  dateTo: vine.date().optional(),
  entityType: vine.string().trim().maxLength(120).optional(),
  page: vine.number().positive().optional(),
  perPage: vine.number().positive().max(100).optional(),
  search: vine.string().trim().maxLength(150).optional(),
  userId: vine.string().uuid().optional(),
})
