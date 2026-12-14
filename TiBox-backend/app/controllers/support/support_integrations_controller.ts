import AiServiceClient, { AiServiceUnavailableError } from '#services/support/ai_service_client'
import TelegramLinkService from '#services/support/telegram_link_service'
import {
  testAiConnectionValidator,
  updateAiIntegrationConfigValidator,
} from '#validators/support'
import type { HttpContext } from '@adonisjs/core/http'

export default class SupportIntegrationsController {
  private aiClient = new AiServiceClient()
  private telegramLinkService = new TelegramLinkService()

  async status() {
    return this.aiClient.health()
  }

  async getConfig({ response }: HttpContext) {
    try {
      return await this.aiClient.getConfig()
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async updateConfig({ request, response }: HttpContext) {
    const payload = await request.validateUsing(updateAiIntegrationConfigValidator)

    try {
      return await this.aiClient.updateConfig(payload)
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async testConnection({ request, response }: HttpContext) {
    const payload = await request.validateUsing(testAiConnectionValidator)

    try {
      return await this.aiClient.testConnection(payload.target)
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async telegramLinkStatus({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return this.telegramLinkService.getForUser(user.id)
  }

  async generateTelegramCode({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return this.telegramLinkService.generateLinkCode(user.id)
  }

  async unlinkTelegram({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    return this.telegramLinkService.unlink(user.id)
  }

  private handleError(error: unknown, response: HttpContext['response']) {
    if (error instanceof AiServiceUnavailableError) {
      return response.status(error.status).send({
        message: error.message,
        details: error.details,
      })
    }

    throw error
  }
}
