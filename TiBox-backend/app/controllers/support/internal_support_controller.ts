import type { SupportTicketSource, SupportTicketStatus } from '#models/support_ticket'
import type { AiAnalyzeResponse } from '#services/support/ai_service_client'
import SupportReportService from '#services/support/support_report_service'
import SupportTicketService from '#services/support/support_ticket_service'
import TelegramLinkService from '#services/support/telegram_link_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class InternalSupportController {
  private ticketService = new SupportTicketService()
  private reportService = new SupportReportService()
  private telegramLinkService = new TelegramLinkService()

  async catalogContext() {
    return this.ticketService.buildAiCatalogContext()
  }

  async verifyTelegramLink({ request, response }: HttpContext) {
    const body = request.only([
      'code',
      'telegramChatId',
      'telegramUserId',
      'telegramUsername',
      'telegramFirstName',
    ])

    if (!body.code || !body.telegramChatId) {
      return response.unprocessableEntity({
        message: 'code y telegramChatId son obligatorios',
      })
    }

    const linked = await this.telegramLinkService.verifyAndLink({
      code: String(body.code),
      telegramChatId: String(body.telegramChatId),
      telegramUserId: body.telegramUserId ? String(body.telegramUserId) : null,
      telegramUsername: body.telegramUsername ? String(body.telegramUsername) : null,
      telegramFirstName: body.telegramFirstName ? String(body.telegramFirstName) : null,
    })

    if (!linked) {
      return response.notFound({
        message: 'Código de vinculación inválido o expirado',
      })
    }

    return linked
  }

  async getUserByTelegramChat({ params, response }: HttpContext) {
    const user = await this.telegramLinkService.findUserByChatId(params.chatId)
    if (!user) {
      return response.notFound({
        message: 'Este chat de Telegram no está vinculado a un usuario de TiBox',
      })
    }

    return user
  }

  async createTicketFromTelegram({ request, response }: HttpContext) {
    const body = request.body() as {
      analysis?: AiAnalyzeResponse
      audioBase64?: string | null
      audioFileName?: string | null
      audioMimeType?: string | null
      messageSentAt?: string | null
      source?: SupportTicketSource
      status?: SupportTicketStatus
      telegramChatId?: string
      telegramMessageId?: string | null
    }

    if (!body.telegramChatId || !body.analysis) {
      return response.unprocessableEntity({
        message: 'telegramChatId y analysis son obligatorios',
      })
    }

    const linkedUser = await this.telegramLinkService.findUserByChatId(String(body.telegramChatId))
    if (!linkedUser) {
      return response.forbidden({
        message: 'Cuenta de Telegram no vinculada',
      })
    }

    const audioBuffer = body.audioBase64 ? Buffer.from(body.audioBase64, 'base64') : null

    const ticket = await this.ticketService.createFromAiAnalysis({
      analysis: body.analysis,
      audio: audioBuffer
        ? {
            buffer: audioBuffer,
            fileName: body.audioFileName || 'telegram-voice.ogg',
            mimeType: body.audioMimeType || 'audio/ogg',
            sizeBytes: audioBuffer.length,
          }
        : null,
      audit: {
        userId: linkedUser.userId,
        ipAddress: request.ip(),
        userAgent: 'TiBox-ai-service/telegram',
      },
      handledBy: linkedUser.userId,
      messageSentAt: body.messageSentAt ?? null,
      source: body.source ?? 'telegram_voice',
      status: body.status ?? 'draft',
      telegramChatId: String(body.telegramChatId),
      telegramMessageId: body.telegramMessageId ? String(body.telegramMessageId) : null,
    })

    return response.created(ticket)
  }

  async applyTelegramAction({ params, request, response }: HttpContext) {
    const body = request.body() as {
      action?: 'confirm_resolved' | 'confirm_open' | 'keep_draft' | 'discard'
      telegramChatId?: string
    }

    if (!body.telegramChatId || !body.action) {
      return response.unprocessableEntity({
        message: 'telegramChatId y action son obligatorios',
      })
    }

    const linkedUser = await this.telegramLinkService.findUserByChatId(String(body.telegramChatId))
    if (!linkedUser) {
      return response.forbidden({ message: 'Cuenta de Telegram no vinculada' })
    }

    const existing = await this.ticketService.find(params.id)
    if (!existing) {
      return response.notFound({ message: 'Caso de soporte no encontrado' })
    }

    const audit = {
      userId: linkedUser.userId,
      ipAddress: request.ip(),
      userAgent: 'TiBox-ai-service/telegram',
    }

    if (body.action === 'discard') {
      await this.ticketService.discard(params.id, audit)
      return {
        action: body.action,
        discarded: true,
        ticketNumber: existing.ticketNumber,
      }
    }

    if (body.action === 'keep_draft') {
      return {
        action: body.action,
        ticket: existing,
      }
    }

    const nextStatus = body.action === 'confirm_resolved' ? 'resolved' : 'open'
    const updated = await this.ticketService.confirm(
      params.id,
      { status: nextStatus },
      audit
    )

    return {
      action: body.action,
      ticket: updated,
    }
  }

  async listPendingForTelegram({ params, response }: HttpContext) {
    const linkedUser = await this.telegramLinkService.findUserByChatId(params.chatId)
    if (!linkedUser) {
      return response.forbidden({ message: 'Cuenta de Telegram no vinculada' })
    }

    const [drafts, open] = await Promise.all([
      this.ticketService.list({
        handledBy: linkedUser.userId,
        status: 'draft',
        perPage: 10,
      }),
      this.ticketService.list({
        handledBy: linkedUser.userId,
        status: 'open',
        perPage: 10,
      }),
    ])

    return {
      user: linkedUser,
      drafts: drafts.data,
      open: open.data,
    }
  }

  async weeklySummaryForTelegram({ params, response }: HttpContext) {
    const linkedUser = await this.telegramLinkService.findUserByChatId(params.chatId)
    if (!linkedUser) {
      return response.forbidden({ message: 'Cuenta de Telegram no vinculada' })
    }

    const dashboard = await this.reportService.dashboard({
      days: 7,
      handledBy: linkedUser.userId,
    })

    return {
      user: linkedUser,
      summary: dashboard.summary,
      byCategory: dashboard.byCategory.slice(0, 5),
    }
  }
}
