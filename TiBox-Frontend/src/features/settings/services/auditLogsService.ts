import { getJson } from '@/shared/services/api'
import type { PaginationMeta } from '@/shared/types/pagination'

export type AuditLogItem = {
  id: string
  userId: string | null
  action: string
  entityType: string | null
  entityId: string | null
  ipAddress: string | null
  createdAt: string
  user?: {
    id: string
    name: string
    email: string
  } | null
}

export type AuditLogFilters = {
  action?: string
  entityType?: string
  page?: number
  perPage?: number
  search?: string
}

type AuditLogsResponse = {
  data: AuditLogItem[]
  meta: PaginationMeta
}

export function getAuditLogs(filters: AuditLogFilters = {}) {
  const params = new URLSearchParams()

  if (filters.action) params.set('action', filters.action)
  if (filters.entityType) params.set('entityType', filters.entityType)
  if (filters.search) params.set('search', filters.search)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.perPage) params.set('perPage', String(filters.perPage))

  const query = params.toString()
  return getJson<AuditLogsResponse>(`/api/v1/audit-logs${query ? `?${query}` : ''}`)
}
