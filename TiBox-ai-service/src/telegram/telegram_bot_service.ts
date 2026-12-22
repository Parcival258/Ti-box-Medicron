import { formatDateTimeForTelegram } from '../ai/date_time.js'
import { AiOrchestrator } from '../ai/orchestrator.js'
import type { AnalyzeResult } from '../ai/schema.js'
import type { ServiceSettings, SettingsManager } from '../config/settings.js'
import { BackendSupportClient, type CreatedTelegramTicket } from './backend_client.js'
import {
  TelegramApiClient,
  type TelegramCallbackQuery,
  type TelegramMessage,
  type TelegramUpdate,
} from './telegram_api.js'

function escapeHtml(value: string | null | undefined) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function formatTicketCard(ticket: CreatedTelegramTicket, analysis: AnalyzeResult) {
  const categoryLabel = [ticket.category?.name, ticket.subtype?.name].filter(Boolean).join(' › ') || 'Sin clasificar'
  const placeLabel =
    [ticket.headquarter?.name, ticket.location?.area, ticket.location?.office]
      .filter(Boolean)
      .join(' · ') || 'Sin sede especificada'

  const occurredLabel = formatDateTimeForTelegram(ticket.occurredAt)

  const lines = [
    `<b>🎙️ Borrador #${ticket.ticketNumber} listo para confirmar</b>`,
    `<b>Título:</b> ${escapeHtml(ticket.title)}`,
    `<b>Categoría:</b> ${escapeHtml(categoryLabel)}`,
    `<b>Sede / Área:</b> ${escapeHtml(placeLabel)}`,
    occurredLabel ? `<b>Fecha soporte:</b> ${escapeHtml(occurredLabel)}` : null,
    `<b>Problema:</b> ${escapeHtml(ticket.problemSummary)}`,
    ticket.resolutionSummary ? `<b>Solución:</b> ${escapeHtml(ticket.resolutionSummary)}` : null,
    ticket.durationMinutes ? `<b>Duración:</b> ${ticket.durationMinutes} min` : null,
    `<i>IA: ${escapeHtml(analysis.providerUsed)} (${Math.round((analysis.extracted.confidence ?? 0.85) * 100)}%)</i>`,
  ].filter(Boolean)

  return lines.join('\n')
}

export class TelegramBotService {
  private pollingAbort: AbortController | null = null
  private pollingPromise: Promise<void> | null = null
  private offset = 0

  constructor(
    private readonly settingsManager: SettingsManager,
    private readonly orchestrator: AiOrchestrator,
    private readonly telegramApi = new TelegramApiClient(),
    private readonly backendClient = new BackendSupportClient()
  ) {}

  async start() {
    await this.reload(this.settingsManager.get())
  }

  async stop() {
    if (this.pollingAbort) {
      this.pollingAbort.abort()
      this.pollingAbort = null
    }
    if (this.pollingPromise) {
      await this.pollingPromise.catch(() => {})
      this.pollingPromise = null
    }
  }

  async reload(settings: ServiceSettings) {
    await this.stop()

    if (!settings.telegram.enabled || !settings.telegram.botToken) {
      return
    }

    if (settings.telegram.mode === 'webhook') {
      if (settings.telegram.webhookUrl) {
        await this.telegramApi.setWebhook(
          settings.telegram.botToken,
          settings.telegram.webhookUrl,
          settings.telegram.webhookSecret
        )
      }
      return
    }

    // Modo polling: asegurarse de limpiar webhook anterior
    await this.telegramApi.deleteWebhook(settings.telegram.botToken).catch(() => {})
    this.pollingAbort = new AbortController()
    const signal = this.pollingAbort.signal
    this.pollingPromise = this.runPollingLoop(signal)
  }

  async testConnection(settings: ServiceSettings): Promise<{
    botUsername?: string
    details: string
    mode: string
    ok: boolean
  }> {
    if (!settings.telegram.botToken) {
      return {
        ok: false,
        mode: settings.telegram.mode,
        details: 'No hay TELEGRAM_BOT_TOKEN configurado.',
      }
    }

    try {
      const me = await this.telegramApi.getMe(settings.telegram.botToken)
      return {
        ok: true,
        mode: settings.telegram.mode,
        botUsername: me.username,
        details: `Bot @${me.username} (${me.first_name}) conectado correctamente`,
      }
    } catch (error) {
      return {
        ok: false,
        mode: settings.telegram.mode,
        details: error instanceof Error ? error.message : 'Error conectando con Telegram API',
      }
    }
  }

  async handleUpdate(update: TelegramUpdate) {
    const settings = this.settingsManager.get()
    const botToken = settings.telegram.botToken
    if (!botToken || !settings.telegram.enabled) {
      return
    }

    if (update.callback_query) {
      await this.handleCallbackQuery(botToken, update.callback_query)
      return
    }

    if (update.message) {
      await this.handleMessage(botToken, update.message, settings)
    }
  }

  private async runPollingLoop(signal: AbortSignal) {
    while (!signal.aborted) {
      const settings = this.settingsManager.get()
      const token = settings.telegram.botToken
      if (!settings.telegram.enabled || settings.telegram.mode !== 'polling' || !token) {
        break
      }

      try {
        const updates = await this.telegramApi.getUpdates(token, this.offset, 20, signal)
        for (const update of updates) {
          this.offset = Math.max(this.offset, update.update_id + 1)
          await this.handleUpdate(update).catch((error) => {
            console.error('[Telegram] Error procesando update:', error)
          })
        }
      } catch (error) {
        if (signal.aborted) break
        console.warn(
          '[Telegram] Polling error (reintentando):',
          error instanceof Error ? error.message : error
        )
        await new Promise((resolve) =>
          setTimeout(resolve, Math.max(1500, settings.telegram.pollingIntervalMs))
        )
      }
    }
  }

  private async handleMessage(
    botToken: string,
    message: TelegramMessage,
    settings: ServiceSettings
  ) {
    const chatId = String(message.chat.id)
    const text = message.text?.trim()

    if (text?.startsWith('/start')) {
      await this.telegramApi.sendMessage(
        botToken,
        chatId,
        [
          '<b>Bienvenido al Bot de Soporte TiBox Medicron</b>',
          '',
          '1. Entra a <b>TiBox → Casos e Informes → IA y Telegram</b> y genera tu código de vinculación.',
          '2. Envía aquí: <code>/vincular 123456</code>',
          '3. Luego envía una <b>nota de voz</b> o texto describiendo el caso que atendiste.',
          '',
          'Comandos útiles: /pendientes · /resumen',
        ].join('\n')
      )
      return
    }

    if (text?.startsWith('/vincular')) {
      const code = text.replace(/^\/vincular\s*/i, '').trim()
      if (!code) {
        await this.telegramApi.sendMessage(
          botToken,
          chatId,
          'Uso correcto: <code>/vincular 123456</code>'
        )
        return
      }

      try {
        const linked = await this.backendClient.verifyTelegramLink({
          code,
          telegramChatId: chatId,
          telegramUserId: message.from ? String(message.from.id) : null,
          telegramUsername: message.from?.username ?? null,
          telegramFirstName: message.from?.first_name ?? null,
        })
        await this.telegramApi.sendMessage(
          botToken,
          chatId,
          `✅ Cuenta vinculada con <b>${escapeHtml(linked.userName)}</b>. Ya puedes enviarme notas de voz para registrar casos.`
        )
      } catch (error) {
        await this.telegramApi.sendMessage(
          botToken,
          chatId,
          `❌ No se pudo vincular: ${escapeHtml(error instanceof Error ? error.message : 'Código inválido')}`
        )
      }
      return
    }

    // Verificar que el chat esté vinculado para el resto de comandos y notas
    let linkedUser: { userId: string; userName: string }
    try {
      linkedUser = await this.backendClient.getUserByTelegramChat(chatId)
    } catch {
      await this.telegramApi.sendMessage(
        botToken,
        chatId,
        '🔒 Tu chat aún no está vinculado. Genera un código en TiBox y envía <code>/vincular TU_CODIGO</code>.'
      )
      return
    }

    if (text?.startsWith('/pendientes')) {
      const pending = await this.backendClient.listPending(chatId)
      const draftsList = pending.drafts
        .map((t) => `• <b>#${t.ticketNumber}</b> (Borrador): ${escapeHtml(t.title)}`)
        .join('\n')
      const openList = pending.open
        .map((t) => `• <b>#${t.ticketNumber}</b> (Abierto): ${escapeHtml(t.title)}`)
        .join('\n')

      await this.telegramApi.sendMessage(
        botToken,
        chatId,
        [
          `<b>Casos pendientes de ${escapeHtml(linkedUser.userName)}</b>`,
          draftsList ? `\n<b>Borradores:</b>\n${draftsList}` : '\nSin borradores pendientes.',
          openList ? `\n<b>Abiertos:</b>\n${openList}` : '\nSin casos abiertos.',
        ].join('\n')
      )
      return
    }

    if (text?.startsWith('/resumen')) {
      const summary = await this.backendClient.weeklySummary(chatId)
      const cats = summary.byCategory
        .map((c) => `• ${escapeHtml(c.name)}: <b>${c.count}</b>`)
        .join('\n')

      await this.telegramApi.sendMessage(
        botToken,
        chatId,
        [
          `<b>📊 Tu resumen últimos 7 días (${escapeHtml(linkedUser.userName)})</b>`,
          `• Casos atendidos: <b>${summary.summary.totalTickets}</b>`,
          `• Resueltos: <b>${summary.summary.resolvedTickets}</b> (${summary.summary.resolutionRate}%)`,
          `• Tiempo promedio: <b>${summary.summary.avgResolutionMinutes} min</b>`,
          cats ? `\n<b>Por categoría:</b>\n${cats}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      )
      return
    }

    const messageSentAt =
      typeof message.date === 'number' && Number.isFinite(message.date) && message.date > 0
        ? new Date(message.date * 1000).toISOString()
        : new Date().toISOString()

    // Nota de voz o archivo de audio
    const voiceOrAudio = message.voice ?? message.audio
    if (voiceOrAudio) {
      await this.telegramApi.sendMessage(
        botToken,
        chatId,
        '⏳ Transcribiendo y clasificando tu nota de voz...',
        undefined,
        message.message_id
      )

      try {
        const [{ buffer, filePath }, context] = await Promise.all([
          this.telegramApi.downloadFile(botToken, voiceOrAudio.file_id),
          this.backendClient.getCatalogContext(),
        ])

        const fileName = filePath.split('/').pop() || 'telegram-voice.ogg'
        const mimeType = voiceOrAudio.mime_type || 'audio/ogg'
        const analysis = await this.orchestrator.analyzeVoice(
          { audioBuffer: buffer, fileName, mimeType, context, referenceTime: messageSentAt },
          settings
        )

        const ticket = await this.backendClient.createTicketFromTelegram({
          telegramChatId: chatId,
          telegramMessageId: String(message.message_id),
          messageSentAt,
          source: 'telegram_voice',
          status: 'draft',
          audioBase64: buffer.toString('base64'),
          audioFileName: fileName,
          audioMimeType: mimeType,
          analysis,
        })

        await this.sendTicketConfirmationCard(botToken, chatId, ticket, analysis)
      } catch (error) {
        await this.telegramApi.sendMessage(
          botToken,
          chatId,
          `❌ Error procesando la nota de voz: ${escapeHtml(error instanceof Error ? error.message : 'Error inesperado')}`
        )
      }
      return
    }

    // Texto descriptivo directo
    if (text && !text.startsWith('/')) {
      try {
        const context = await this.backendClient.getCatalogContext()
        const analysis = await this.orchestrator.analyzeText(
          { text, context, referenceTime: messageSentAt },
          settings
        )
        const ticket = await this.backendClient.createTicketFromTelegram({
          telegramChatId: chatId,
          telegramMessageId: String(message.message_id),
          messageSentAt,
          source: 'telegram_text',
          status: 'draft',
          analysis,
        })

        await this.sendTicketConfirmationCard(botToken, chatId, ticket, analysis)
      } catch (error) {
        await this.telegramApi.sendMessage(
          botToken,
          chatId,
          `❌ Error analizando el mensaje: ${escapeHtml(error instanceof Error ? error.message : 'Error inesperado')}`
        )
      }
    }
  }

  private async sendTicketConfirmationCard(
    botToken: string,
    chatId: string,
    ticket: CreatedTelegramTicket,
    analysis: AnalyzeResult
  ) {
    await this.telegramApi.sendMessage(botToken, chatId, formatTicketCard(ticket, analysis), {
      inline_keyboard: [
        [
          { text: '✅ Confirmar y cerrar', callback_data: `tk:confirm_resolved:${ticket.id}` },
          { text: '📌 Guardar abierto', callback_data: `tk:confirm_open:${ticket.id}` },
        ],
        [
          { text: '✏️ Editar luego en TiBox', callback_data: `tk:keep_draft:${ticket.id}` },
          { text: '🗑️ Descartar', callback_data: `tk:discard:${ticket.id}` },
        ],
      ],
    })
  }

  private async handleCallbackQuery(botToken: string, callback: TelegramCallbackQuery) {
    const data = callback.data ?? ''
    const parts = data.split(':')
    if (parts[0] !== 'tk' || parts.length !== 3) {
      await this.telegramApi.answerCallbackQuery(botToken, callback.id)
      return
    }

    const action = parts[1] as 'confirm_resolved' | 'confirm_open' | 'keep_draft' | 'discard'
    const ticketId = parts[2]
    const chatId = callback.message ? String(callback.message.chat.id) : String(callback.from.id)

    try {
      const result = await this.backendClient.applyTelegramAction(ticketId, {
        telegramChatId: chatId,
        action,
      })

      const statusMessages: Record<typeof action, string> = {
        confirm_resolved: `✅ Caso #${result.ticket?.ticketNumber ?? ''} confirmado y cerrado.`,
        confirm_open: `📌 Caso #${result.ticket?.ticketNumber ?? ''} guardado como Abierto.`,
        keep_draft: `✏️ Caso #${result.ticket?.ticketNumber ?? ''} mantenido en la bandeja de borradores de TiBox.`,
        discard: `🗑️ Borrador #${result.ticketNumber ?? ''} descartado.`,
      }

      await this.telegramApi.answerCallbackQuery(botToken, callback.id, statusMessages[action])

      if (callback.message) {
        const previousText = callback.message.text ?? ''
        const updatedText = `${escapeHtml(previousText)}\n\n<b>${escapeHtml(statusMessages[action])}</b>`
        await this.telegramApi.editMessageText(
          botToken,
          callback.message.chat.id,
          callback.message.message_id,
          updatedText
        )
      }
    } catch (error) {
      await this.telegramApi.answerCallbackQuery(
        botToken,
        callback.id,
        error instanceof Error ? error.message : 'No se pudo actualizar el caso'
      )
    }
  }
}
