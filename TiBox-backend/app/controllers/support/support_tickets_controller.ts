import AiServiceClient, { AiServiceUnavailableError } from '#services/support/ai_service_client'
import { SupportValidationError } from '#services/support/support_category_service'
import SupportTicketService from '#services/support/support_ticket_service'
import {
  confirmSupportTicketValidator,
  createSupportTicketValidator,
  listSupportTicketsValidator,
  resolveSupportTicketValidator,
  supportFromTextValidator,
  updateSupportTicketValidator,
} from '#validators/support'
import type { HttpContext } from '@adonisjs/core/http'
import { DateTime } from 'luxon'
import { readFile } from 'node:fs/promises'

export default class SupportTicketsController {
  private ticketService = new SupportTicketService()
  private aiClient = new AiServiceClient()

  async index({ request }: HttpContext) {
    const filters = await request.validateUsing(listSupportTicketsValidator)
    return this.ticketService.list(filters)
  }

  async show({ params, response }: HttpContext) {
    const ticket = await this.ticketService.find(params.id)
    if (!ticket) {
      return response.notFound({ message: 'Caso de soporte no encontrado' })
    }

    return ticket
  }

  async store({ auth, request, response }: HttpContext) {
    const payload = await request.validateUsing(createSupportTicketValidator)

    try {
      const ticket = await this.ticketService.create(
        payload,
        this.auditContext({ auth, request })
      )
      return response.created(ticket)
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async update({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(updateSupportTicketValidator)

    try {
      const ticket = await this.ticketService.update(
        params.id,
        payload,
        this.auditContext({ auth, request })
      )

      if (!ticket) {
        return response.notFound({ message: 'Caso de soporte no encontrado' })
      }

      return ticket
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async confirm({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(confirmSupportTicketValidator)

    try {
      const ticket = await this.ticketService.confirm(
        params.id,
        payload,
        this.auditContext({ auth, request })
      )

      if (!ticket) {
        return response.notFound({ message: 'Caso de soporte no encontrado' })
      }

      return ticket
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async resolve({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(resolveSupportTicketValidator)

    try {
      const ticket = await this.ticketService.resolve(
        params.id,
        payload,
        this.auditContext({ auth, request })
      )

      if (!ticket) {
        return response.notFound({ message: 'Caso de soporte no encontrado' })
      }

      return ticket
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async destroy({ auth, params, request, response }: HttpContext) {
    const discarded = await this.ticketService.discard(
      params.id,
      this.auditContext({ auth, request })
    )

    if (!discarded) {
      return response.notFound({ message: 'Caso de soporte no encontrado' })
    }

    return response.noContent()
  }

  async escalate({ auth, params, request, response }: HttpContext) {
    try {
      const result = await this.ticketService.escalateToFailure(
        params.id,
        this.auditContext({ auth, request })
      )

      if (!result) {
        return response.notFound({ message: 'Caso de soporte no encontrado' })
      }

      return result
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async fromVoice({ auth, request, response }: HttpContext) {
    const audioFile = request.file('audio', {
      size: '20mb',
      extnames: ['webm', 'ogg', 'mp3', 'wav', 'm4a', 'mp4', 'aac', 'flac', 'mpeg'],
    })

    if (!audioFile) {
      return response.unprocessableEntity({
        message: 'Debes adjuntar un archivo de audio válido',
      })
    }

    if (!audioFile.isValid || !audioFile.tmpPath) {
      return response.unprocessableEntity({
        message: audioFile.errors[0]?.message ?? 'El archivo de audio no es válido',
        errors: audioFile.errors,
      })
    }

    try {
      const rawMessageSentAt = request.input('messageSentAt')
      const rawOccurredAt = request.input('occurredAt')
      const referenceTime =
        (typeof rawMessageSentAt === 'string' && rawMessageSentAt.trim()) ||
        DateTime.local().toISO()!
      const occurredAt =
        typeof rawOccurredAt === 'string' && rawOccurredAt.trim() ? rawOccurredAt.trim() : null

      const buffer = await readFile(audioFile.tmpPath)
      const mimeType =
        audioFile.headers['content-type'] ||
        this.inferAudioMimeType(audioFile.extname ?? 'webm')
      const context = await this.ticketService.buildAiCatalogContext()
      const analysis = await this.aiClient.analyzeVoice(
        buffer,
        audioFile.clientName || `voice-note.${audioFile.extname || 'webm'}`,
        mimeType,
        context,
        referenceTime
      )

      const user = auth.getUserOrFail()
      const ticket = await this.ticketService.createFromAiAnalysis({
        analysis,
        audio: {
          buffer,
          fileName: audioFile.clientName || `voice-note.${audioFile.extname || 'webm'}`,
          mimeType,
          sizeBytes: audioFile.size,
        },
        audit: this.auditContext({ auth, request }),
        handledBy: user.id,
        messageSentAt: referenceTime,
        occurredAt,
        source: 'voice_pwa',
        status: 'draft',
      })

      return response.created({
        ticket,
        analysis,
      })
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async fromText({ auth, request, response }: HttpContext) {
    const payload = await request.validateUsing(supportFromTextValidator)

    try {
      const referenceTime = payload.messageSentAt?.trim() || DateTime.local().toISO()!
      const context = await this.ticketService.buildAiCatalogContext()
      const analysis = await this.aiClient.analyzeText(payload.text, context, referenceTime)
      const user = auth.getUserOrFail()

      const ticket = await this.ticketService.createFromAiAnalysis({
        analysis,
        audit: this.auditContext({ auth, request }),
        handledBy: user.id,
        messageSentAt: referenceTime,
        occurredAt: payload.occurredAt ?? null,
        source: 'manual',
        status: payload.saveAsDraft === false ? 'open' : 'draft',
      })

      return response.created({
        ticket,
        analysis,
      })
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async audio({ params, response }: HttpContext) {
    const ticket = await this.ticketService.find(params.id)
    if (!ticket || !ticket.audioFilePath) {
      return response.notFound({ message: 'Audio del caso no encontrado' })
    }

    const fullPath = this.ticketService.resolveAudioPath(ticket)
    if (!fullPath) {
      return response.notFound({ message: 'Audio del caso no encontrado' })
    }

    if (ticket.audioMimeType) {
      response.header('Content-Type', ticket.audioMimeType)
    }

    return response.download(fullPath)
  }

  private inferAudioMimeType(ext: string) {
    const clean = ext.toLowerCase()
    if (clean === 'ogg') return 'audio/ogg'
    if (clean === 'mp3') return 'audio/mpeg'
    if (clean === 'wav') return 'audio/wav'
    if (clean === 'm4a' || clean === 'mp4') return 'audio/m4a'
    return 'audio/webm'
  }

  private handleError(error: unknown, response: HttpContext['response']) {
    if (error instanceof SupportValidationError) {
      return response.unprocessableEntity({
        message: error.message,
        errors: error.errors,
      })
    }

    if (error instanceof AiServiceUnavailableError) {
      return response.status(error.status).send({
        message: error.message,
        details: error.details,
      })
    }

    throw error
  }

  private auditContext({ auth, request }: Pick<HttpContext, 'auth' | 'request'>) {
    return {
      userId: auth.isAuthenticated ? auth.getUserOrFail().id : null,
      ipAddress: request.ip(),
      userAgent: request.header('user-agent') ?? null,
    }
  }
}
