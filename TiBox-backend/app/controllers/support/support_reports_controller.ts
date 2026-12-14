import AiServiceClient, { AiServiceUnavailableError } from '#services/support/ai_service_client'
import SupportReportService from '#services/support/support_report_service'
import {
  supportDashboardQueryValidator,
  supportReportQueryValidator,
} from '#validators/support'
import type { HttpContext } from '@adonisjs/core/http'

export default class SupportReportsController {
  private reportService = new SupportReportService()
  private aiClient = new AiServiceClient()

  async dashboard({ request }: HttpContext) {
    const filters = await request.validateUsing(supportDashboardQueryValidator)
    return this.reportService.dashboard(filters)
  }

  async report({ request }: HttpContext) {
    const filters = await request.validateUsing(supportReportQueryValidator)
    return this.reportService.report(filters)
  }

  async exportCsv({ request, response }: HttpContext) {
    const filters = await request.validateUsing(supportReportQueryValidator)
    const { filename, content } = await this.reportService.exportCsv(filters)

    response.header('Content-Type', 'text/csv; charset=utf-8')
    response.header('Content-Disposition', `attachment; filename="${filename}"`)
    return response.send(content)
  }

  async executiveSummary({ request, response }: HttpContext) {
    const filters = await request.validateUsing(supportReportQueryValidator)
    const reportData = await this.reportService.report(filters)

    if (!this.aiClient.isConfigured()) {
      return {
        providerUsed: 'deterministic',
        summary: reportData.deterministicSummary,
      }
    }

    try {
      return await this.aiClient.generateExecutiveSummary({
        period: reportData.period,
        summary: reportData.summary,
        byCategory: reportData.byCategory.slice(0, 8),
        topSubtypes: reportData.topSubtypes.slice(0, 8),
        byHeadquarter: reportData.byHeadquarter,
        byTechnician: reportData.byTechnician,
        recurringEquipment: reportData.recurringEquipment,
        highlights: reportData.highlights,
        deterministicSummary: reportData.deterministicSummary,
      })
    } catch (error) {
      if (error instanceof AiServiceUnavailableError) {
        return response.ok({
          providerUsed: 'deterministic',
          summary: reportData.deterministicSummary,
          warning: error.message,
        })
      }

      throw error
    }
  }
}
