import {
  buildUrl,
  deleteJson,
  getJson,
  patchJson,
  postForm,
  postJson,
  putJson,
} from '@/shared/services/api'
import type {
  AiServicePublicConfig,
  AiServiceStatus,
  SupportCategory,
  SupportDashboardResponse,
  SupportReportQuery,
  SupportReportResponse,
  SupportSubtype,
  SupportTicket,
  SupportTicketFilters,
  SupportTicketPayload,
  SupportTicketPriority,
  SupportTicketsPage,
  TelegramLinkStatus,
  VoiceAnalyzeResponse,
} from '../types'

function buildQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value))
    }
  }
  const encoded = qs.toString()
  return encoded ? `?${encoded}` : ''
}

export function getSupportCategories(includeInactive = false) {
  return getJson<SupportCategory[]>(
    `/api/v1/support/categories${includeInactive ? '?includeInactive=true' : ''}`
  )
}

export function createSupportCategory(payload: {
  name: string
  description?: string | null
  color?: string | null
}) {
  return postJson<SupportCategory>('/api/v1/support/categories', payload)
}

export function updateSupportCategory(
  id: string,
  payload: { name?: string; description?: string | null; color?: string | null; isActive?: boolean }
) {
  return patchJson<SupportCategory>(`/api/v1/support/categories/${id}`, payload)
}

export function createSupportSubtype(payload: {
  categoryId: string
  name: string
  description?: string | null
  defaultPriority?: SupportTicketPriority
}) {
  return postJson<SupportSubtype>('/api/v1/support/subtypes', payload)
}

export function updateSupportSubtype(
  id: string,
  payload: {
    name?: string
    description?: string | null
    defaultPriority?: SupportTicketPriority
    isActive?: boolean
  }
) {
  return patchJson<SupportSubtype>(`/api/v1/support/subtypes/${id}`, payload)
}

export function getSupportTickets(filters: SupportTicketFilters = {}) {
  return getJson<SupportTicketsPage>(`/api/v1/support/tickets${buildQuery(filters)}`)
}

export function createSupportTicket(payload: SupportTicketPayload) {
  return postJson<SupportTicket>('/api/v1/support/tickets', payload)
}

export function updateSupportTicket(id: string, payload: Partial<SupportTicketPayload>) {
  return patchJson<SupportTicket>(`/api/v1/support/tickets/${id}`, payload)
}

export function confirmSupportTicket(
  id: string,
  payload: Partial<SupportTicketPayload> & { status?: 'open' | 'in_progress' | 'resolved' }
) {
  return patchJson<SupportTicket>(`/api/v1/support/tickets/${id}/confirm`, payload)
}

export function resolveSupportTicket(
  id: string,
  payload: { resolutionSummary?: string | null; durationMinutes?: number | null }
) {
  return patchJson<SupportTicket>(`/api/v1/support/tickets/${id}/resolve`, payload)
}

export function deleteSupportTicket(id: string) {
  return deleteJson(`/api/v1/support/tickets/${id}`)
}

export function escalateSupportTicket(id: string) {
  return postJson<{ ticket: SupportTicket; alreadyEscalated: boolean }>(
    `/api/v1/support/tickets/${id}/escalate`,
    {}
  )
}

export function createSupportTicketFromVoice(
  audioBlob: Blob,
  fileName = 'nota-voz.webm',
  options?: { occurredAt?: string | null; messageSentAt?: string | null }
) {
  const formData = new FormData()
  formData.append('audio', audioBlob, fileName)
  formData.append('messageSentAt', options?.messageSentAt ?? new Date().toISOString())
  if (options?.occurredAt) {
    formData.append('occurredAt', options.occurredAt)
  }
  return postForm<VoiceAnalyzeResponse>('/api/v1/support/tickets/from-voice', formData)
}

export function createSupportTicketFromText(
  text: string,
  saveAsDraft = true,
  options?: { occurredAt?: string | null; messageSentAt?: string | null }
) {
  return postJson<VoiceAnalyzeResponse>('/api/v1/support/tickets/from-text', {
    text,
    saveAsDraft,
    messageSentAt: options?.messageSentAt ?? new Date().toISOString(),
    ...(options?.occurredAt ? { occurredAt: options.occurredAt } : {}),
  })
}

export function getSupportTicketAudioUrl(ticketId: string) {
  return buildUrl(`/api/v1/support/tickets/${ticketId}/audio`)
}

export function getSupportDashboard(filters: {
  days?: number
  headquarterId?: string
  handledBy?: string
  categoryId?: string
} = {}) {
  return getJson<SupportDashboardResponse>(`/api/v1/support/dashboard${buildQuery(filters)}`)
}

export function getSupportReport(query: SupportReportQuery) {
  return getJson<SupportReportResponse>(`/api/v1/support/reports${buildQuery(query)}`)
}

export function getSupportReportCsvUrl(query: SupportReportQuery) {
  return buildUrl(`/api/v1/support/reports/export${buildQuery(query)}`)
}

export function generateSupportExecutiveSummary(query: SupportReportQuery) {
  return postJson<{ providerUsed: string; summary: string; warning?: string }>(
    `/api/v1/support/reports/executive-summary${buildQuery(query)}`,
    {}
  )
}

export function getSupportIntegrationsStatus() {
  return getJson<AiServiceStatus>('/api/v1/support/integrations/status')
}

export function getSupportIntegrationsConfig() {
  return getJson<AiServicePublicConfig>('/api/v1/support/integrations/config')
}

export function updateSupportIntegrationsConfig(payload: Record<string, unknown>) {
  return putJson<AiServicePublicConfig>('/api/v1/support/integrations/config', payload)
}

export function testSupportIntegrationConnection(
  target: 'gemini' | 'whisper' | 'ollama' | 'telegram' | 'all'
) {
  return postJson<{ target: string; results: Record<string, unknown> }>(
    '/api/v1/support/integrations/test',
    { target }
  )
}

export function getTelegramLinkStatus() {
  return getJson<TelegramLinkStatus>('/api/v1/support/telegram/link')
}

export function generateTelegramLinkCode() {
  return postJson<TelegramLinkStatus>('/api/v1/support/telegram/link-code', {})
}

export function unlinkTelegramAccount() {
  return deleteJson('/api/v1/support/telegram/link')
}
