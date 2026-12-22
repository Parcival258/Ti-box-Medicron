import type { AnalyzeResult, CatalogContext } from '../ai/schema.js'

export type CreatedTelegramTicket = {
  category?: { name: string } | null
  createdAt?: string | null
  durationMinutes?: number | null
  headquarter?: { name: string } | null
  id: string
  location?: { area?: string | null; office?: string | null } | null
  occurredAt?: string | null
  priority: string
  problemSummary: string
  resolutionSummary?: string | null
  status: string
  subtype?: { name: string } | null
  ticketNumber: number
  title: string
}

export class BackendSupportClient {
  private get baseUrl() {
    return (process.env.TIBOX_BACKEND_URL || 'http://localhost:3333').replace(/\/$/, '')
  }

  private get secret() {
    return process.env.AI_SERVICE_SECRET || ''
  }

  getCatalogContext() {
    return this.request<CatalogContext>('/api/v1/internal/support/catalog-context', {
      method: 'GET',
    })
  }

  async verifyTelegramLink(payload: {
    code: string
    telegramChatId: string
    telegramFirstName?: string | null
    telegramUserId?: string | null
    telegramUsername?: string | null
  }) {
    const result = await this.request<{ userId?: string; userName?: string }>(
      '/api/v1/internal/support/telegram/verify-link',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )

    if (!result?.userId || !result?.userName) {
      throw new Error('Respuesta inesperada del backend al verificar la vinculación.')
    }

    return {
      userId: result.userId,
      userName: result.userName,
    }
  }

  getUserByTelegramChat(chatId: string) {
    return this.request<{ userId: string; userName: string }>(
      `/api/v1/internal/support/telegram/user/${encodeURIComponent(chatId)}`,
      { method: 'GET' }
    )
  }

  createTicketFromTelegram(payload: {
    analysis: AnalyzeResult
    audioBase64?: string | null
    audioFileName?: string | null
    audioMimeType?: string | null
    messageSentAt?: string | null
    source: 'telegram_voice' | 'telegram_text'
    status?: 'draft' | 'open' | 'resolved'
    telegramChatId: string
    telegramMessageId?: string | null
  }) {
    return this.request<CreatedTelegramTicket>('/api/v1/internal/support/tickets/from-telegram', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  applyTelegramAction(
    ticketId: string,
    payload: {
      action: 'confirm_resolved' | 'confirm_open' | 'keep_draft' | 'discard'
      telegramChatId: string
    }
  ) {
    return this.request<{
      action: string
      discarded?: boolean
      ticket?: CreatedTelegramTicket
      ticketNumber?: number
    }>(`/api/v1/internal/support/tickets/${encodeURIComponent(ticketId)}/telegram-action`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  listPending(chatId: string) {
    return this.request<{
      drafts: CreatedTelegramTicket[]
      open: CreatedTelegramTicket[]
      user: { userId: string; userName: string }
    }>(`/api/v1/internal/support/telegram/pending/${encodeURIComponent(chatId)}`, {
      method: 'GET',
    })
  }

  weeklySummary(chatId: string) {
    return this.request<{
      byCategory: Array<{ count: number; name: string }>
      summary: {
        avgResolutionMinutes: number
        resolutionRate: number
        resolvedTickets: number
        totalTickets: number
      }
      user: { userId: string; userName: string }
    }>(`/api/v1/internal/support/telegram/summary/${encodeURIComponent(chatId)}`, {
      method: 'GET',
    })
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(this.secret ? { 'X-Service-Token': this.secret } : {}),
        ...(init.headers as Record<string, string> | undefined),
      },
      signal: AbortSignal.timeout(15000),
    })

    const raw = await response.text()
    const parsed = raw ? (JSON.parse(raw) as unknown) : null

    if (!response.ok) {
      const message =
        parsed && typeof parsed === 'object' && 'message' in parsed && typeof parsed.message === 'string'
          ? parsed.message
          : `Backend respondió HTTP ${response.status}`
      const err = new Error(message) as Error & { status?: number }
      err.status = response.status
      throw err
    }

    return parsed as T
  }
}
