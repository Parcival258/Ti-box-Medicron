import AuditLog from '#models/audit_log'
import { listAuditLogsValidator } from '#validators/audit_log'
import type { HttpContext } from '@adonisjs/core/http'

export default class AuditLogsController {
  async index({ request }: HttpContext) {
    const filters = await request.validateUsing(listAuditLogsValidator)
    const query = AuditLog.query()
      .preload('user', (userQuery) => userQuery.select(['id', 'name', 'email']))
      .orderBy('created_at', 'desc')

    if (filters.action) {
      query.where('action', filters.action)
    }

    if (filters.entityType) {
      query.where('entity_type', filters.entityType)
    }

    if (filters.userId) {
      query.where('user_id', filters.userId)
    }

    if (filters.dateFrom) {
      query.where('created_at', '>=', filters.dateFrom.startOf('day').toSQL()!)
    }

    if (filters.dateTo) {
      query.where('created_at', '<=', filters.dateTo.endOf('day').toSQL()!)
    }

    if (filters.search) {
      query.where((builder) => {
        builder
          .whereILike('action', `%${filters.search}%`)
          .orWhereILike('entity_type', `%${filters.search}%`)
          .orWhereILike('ip_address', `%${filters.search}%`)
      })
    }

    return query.paginate(filters.page ?? 1, filters.perPage ?? 30)
  }
}
