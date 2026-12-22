import type { PaginationMeta } from '@/shared/types/pagination'

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical'
export type SupportTicketStatus = 'draft' | 'open' | 'in_progress' | 'resolved' | 'discarded'
export type SupportTicketSource = 'manual' | 'voice_pwa' | 'telegram_voice' | 'telegram_text'
export type SupportReportPeriodType = 'month' | 'quarter' | 'year' | 'custom'

export type SupportSubtype = {
  id: string
  categoryId: string
  name: string
  slug: string
  description: string | null
  defaultPriority: SupportTicketPriority
  isActive: boolean
  sortOrder: number
}

export type SupportCategory = {
  id: string
  name: string
  slug: string
  description: string | null
  color: string | null
  isActive: boolean
  sortOrder: number
  subtypes: SupportSubtype[]
}

export type SupportTicket = {
  id: string
  ticketNumber: number
  title: string
  problemSummary: string
  resolutionSummary: string | null
  categoryId: string | null
  subtypeId: string | null
  priority: SupportTicketPriority
  status: SupportTicketStatus
  source: SupportTicketSource
  headquarterId: string | null
  locationId: string | null
  equipmentId: string | null
  failureReportId: string | null
  maintenanceRecordId: string | null
  requesterUserId: string | null
  requesterName: string | null
  handledBy: string | null
  createdBy: string | null
  durationMinutes: number | null
  occurredAt: string
  resolvedAt: string | null
  rawTranscript: string | null
  aiProvider: string | null
  aiConfidence: number | null
  aiExtractedPayload: Record<string, unknown> | null
  audioFilePath: string | null
  audioFileName: string | null
  audioMimeType: string | null
  telegramChatId: string | null
  createdAt: string
  updatedAt: string
  category?: { id: string; name: string; slug: string; color: string | null } | null
  subtype?: { id: string; name: string; slug: string } | null
  headquarter?: { id: string; name: string } | null
  location?: { id: string; area: string | null; floor: string | null; office: string | null } | null
  equipment?: {
    id: string
    internalCode: string
    type: string
    brand: string | null
    model: string | null
  } | null
  handler?: { id: string; name: string; email: string } | null
  requesterUser?: { id: string; name: string; email: string } | null
}

export type SupportTicketsPage = {
  data: SupportTicket[]
  meta: PaginationMeta
  draftCount: number
}

export type SupportTicketFilters = {
  search?: string
  status?: SupportTicketStatus | ''
  priority?: SupportTicketPriority | ''
  source?: SupportTicketSource | ''
  categoryId?: string
  headquarterId?: string
  handledBy?: string
  from?: string
  to?: string
  page?: number
  perPage?: number
}

export type SupportTicketPayload = {
  title: string
  problemSummary: string
  resolutionSummary?: string | null
  categoryId?: string | null
  subtypeId?: string | null
  priority?: SupportTicketPriority
  status?: SupportTicketStatus
  source?: SupportTicketSource
  headquarterId?: string | null
  locationId?: string | null
  equipmentId?: string | null
  requesterUserId?: string | null
  requesterName?: string | null
  handledBy?: string | null
  durationMinutes?: number | null
  occurredAt?: string | null
}

export type SupportMetricsSummary = {
  totalTickets: number
  resolvedTickets: number
  openTickets: number
  draftTickets: number
  escalatedTickets: number
  resolutionRate: number
  avgResolutionMinutes: number
  medianResolutionMinutes: number
  totalHoursInvested: number
  weeklyAverageTickets: number
  previousPeriodTotal: number
  volumeDeltaPercent: number | null
  avgTimeDeltaPercent: number | null
}

export type WeeklyTrendPoint = {
  weekKey: string
  weekStart: string
  weekLabel: string
  total: number
  resolved: number
  avgMinutes: number
}

export type MonthlyTrendPoint = {
  monthKey: string
  monthLabel: string
  total: number
  resolved: number
  avgMinutes: number
}

export type CategoryBreakdown = {
  categoryId: string | null
  name: string
  color: string
  count: number
  percentage: number
  avgMinutes: number
  subtypes: Array<{
    subtypeId: string | null
    name: string
    count: number
    percentage: number
    avgMinutes: number
  }>
}

export type SubtypeBreakdown = {
  subtypeId: string | null
  name: string
  categoryName: string
  count: number
  percentage: number
  avgMinutes: number
}

export type HeadquarterBreakdown = {
  headquarterId: string | null
  name: string
  count: number
  percentage: number
  avgMinutes: number
}

export type TechnicianBreakdown = {
  userId: string | null
  name: string
  count: number
  resolved: number
  resolutionRate: number
  totalMinutes: number
  avgMinutes: number
}

export type SupportDashboardResponse = {
  range: { from: string | null; to: string | null; label: string }
  summary: SupportMetricsSummary
  weeklyTrend: WeeklyTrendPoint[]
  monthlyTrend: MonthlyTrendPoint[]
  byDayOfWeek: Array<{ dayIndex: number; dayLabel: string; count: number }>
  byCategory: CategoryBreakdown[]
  topSubtypes: SubtypeBreakdown[]
  byHeadquarter: HeadquarterBreakdown[]
  byTechnician: TechnicianBreakdown[]
  bySource: Array<{ source: SupportTicketSource; label: string; count: number; percentage: number }>
  byPriority: Array<{ priority: SupportTicketPriority; label: string; count: number; percentage: number }>
  recurringEquipment: Array<{ equipmentId: string; internalCode: string; label: string; count: number }>
  recurringLocations: Array<{ locationId: string; label: string; headquarterName: string; count: number }>
  draftTickets: SupportTicket[]
  recentTickets: SupportTicket[]
}

export type SupportReportResponse = {
  period: {
    type: SupportReportPeriodType
    label: string
    from: string | null
    to: string | null
    previousFrom: string | null
    previousTo: string | null
  }
  summary: SupportMetricsSummary
  weeklyTrend: WeeklyTrendPoint[]
  monthlyTrend: MonthlyTrendPoint[]
  byDayOfWeek: Array<{ dayIndex: number; dayLabel: string; count: number }>
  byCategory: CategoryBreakdown[]
  topSubtypes: SubtypeBreakdown[]
  byHeadquarter: HeadquarterBreakdown[]
  byTechnician: TechnicianBreakdown[]
  bySource: Array<{ source: SupportTicketSource; label: string; count: number; percentage: number }>
  byPriority: Array<{ priority: SupportTicketPriority; label: string; count: number; percentage: number }>
  recurringEquipment: Array<{ equipmentId: string; internalCode: string; label: string; count: number }>
  recurringLocations: Array<{ locationId: string; label: string; headquarterName: string; count: number }>
  highlights: string[]
  deterministicSummary: string
  tickets: Array<{
    id: string
    ticketNumber: number
    title: string
    problemSummary: string
    resolutionSummary: string | null
    status: SupportTicketStatus
    statusLabel: string
    priority: SupportTicketPriority
    priorityLabel: string
    source: SupportTicketSource
    sourceLabel: string
    categoryName: string
    subtypeName: string
    headquarterName: string
    locationLabel: string
    equipmentCode: string | null
    requesterName: string | null
    handlerName: string
    durationMinutes: number | null
    occurredAt: string | null
    createdAt: string | null
    resolvedAt: string | null
  }>
}

export type SupportReportQuery = {
  periodType: SupportReportPeriodType
  year: number
  quarter?: number
  month?: number
  from?: string
  to?: string
  headquarterId?: string
  handledBy?: string
  categoryId?: string
  source?: SupportTicketSource | ''
}

export type AiServiceStatus = {
  configured: boolean
  reachable: boolean
  aiMode?: 'gemini' | 'local' | 'auto'
  primaryProvider?: 'gemini' | 'local'
  geminiConfigured?: boolean
  telegramEnabled?: boolean
  telegramMode?: 'polling' | 'webhook'
  message?: string
}

export type AiServicePublicConfig = {
  aiMode: 'gemini' | 'local' | 'auto'
  primaryProvider: 'gemini' | 'local'
  gemini: {
    hasApiKey: boolean
    apiKeyPreview: string | null
    model: string
    timeoutMs: number
  }
  local: {
    whisperUrl: string
    whisperModel: string
    whisperLanguage: string
    ollamaUrl: string
    ollamaModel: string
    timeoutMs: number
  }
  telegram: {
    enabled: boolean
    mode: 'polling' | 'webhook'
    hasBotToken: boolean
    botTokenPreview: string | null
    webhookUrl: string | null
    hasWebhookSecret: boolean
    pollingIntervalMs: number
  }
}

export type TelegramLinkStatus = {
  linked: boolean
  telegramChatId: string | null
  telegramUsername: string | null
  telegramFirstName: string | null
  linkedAt: string | null
  linkCode: string | null
  linkCodeExpiresAt: string | null
}

export type VoiceAnalyzeResponse = {
  ticket: SupportTicket
  analysis: {
    transcript: string
    providerUsed: string
    fallbackUsed: boolean
    fallbackReason?: string | null
    latencyMs: number
    extracted: Record<string, unknown>
  }
}
