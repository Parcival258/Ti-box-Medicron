import AlertService, { AlertAuthorizationError } from '#services/alerts/alert_service'
import AuthorizationService from '#services/auth/authorization_service'
import {
  alertNoteValidator,
  assignAlertValidator,
  listAlertValidator,
  runAlertChecksValidator,
} from '#validators/alert'
import type { HttpContext } from '@adonisjs/core/http'

export default class AlertsController {
  private alertService = new AlertService()
  private authorizationService = new AuthorizationService()

  async index({ request }: HttpContext) {
    const filters = await request.validateUsing(listAlertValidator)

    return this.alertService.list(filters)
  }

  async catalogs() {
    return this.alertService.catalogs()
  }

  async runChecks({ auth, request, response }: HttpContext) {
    const payload = await request.validateUsing(runAlertChecksValidator)
    const result = await this.alertService.runAutomaticChecks(
      payload.referenceDate,
      this.auditContext({ auth, request })
    )

    return response.created(result)
  }

  async acknowledge({ auth, params, request, response }: HttpContext) {
    const canManageAlerts = await this.canManageAlerts({ auth })

    try {
      const alert = await this.alertService.acknowledge(
        params.id,
        this.auditContext({ auth, request }),
        { canManageAlerts }
      )

      if (!alert) {
        return response.notFound({ message: 'Alert not found' })
      }

      return alert
    } catch (error) {
      return this.handleAuthorizationError(error, response)
    }
  }

  async assign({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(assignAlertValidator)
    const alert = await this.alertService.assign(
      params.id,
      payload.assignedTo,
      this.auditContext({ auth, request })
    )

    if (!alert) {
      return response.notFound({ message: 'Alert or assignee not found' })
    }

    return alert
  }

  async selfAssign({ auth, params, request, response }: HttpContext) {
    const canManageAlerts = await this.canManageAlerts({ auth })

    try {
      const alert = await this.alertService.selfAssign(
        params.id,
        this.auditContext({ auth, request }),
        { canManageAlerts }
      )

      if (!alert) {
        return response.notFound({ message: 'Alert not found' })
      }

      return alert
    } catch (error) {
      return this.handleAuthorizationError(error, response)
    }
  }

  async addNote({ auth, params, request, response }: HttpContext) {
    const payload = await request.validateUsing(alertNoteValidator)
    const canManageAlerts = await this.canManageAlerts({ auth })

    try {
      const alert = await this.alertService.addNote(
        params.id,
        payload.note,
        this.auditContext({ auth, request }),
        { canManageAlerts }
      )

      if (!alert) {
        return response.notFound({ message: 'Alert not found' })
      }

      return alert
    } catch (error) {
      return this.handleAuthorizationError(error, response)
    }
  }

  async resolve({ auth, params, request, response }: HttpContext) {
    const alert = await this.alertService.resolve(params.id, this.auditContext({ auth, request }))

    if (!alert) {
      return response.notFound({ message: 'Alert not found' })
    }

    return alert
  }

  async dismiss({ auth, params, request, response }: HttpContext) {
    const canManageAlerts = await this.canManageAlerts({ auth })

    try {
      const alert = await this.alertService.dismiss(
        params.id,
        this.auditContext({ auth, request }),
        { canManageAlerts }
      )

      if (!alert) {
        return response.notFound({ message: 'Alert not found' })
      }

      return alert
    } catch (error) {
      return this.handleAuthorizationError(error, response)
    }
  }

  private canManageAlerts({ auth }: Pick<HttpContext, 'auth'>) {
    return this.authorizationService.hasAnyPermission(auth.getUserOrFail(), ['alerts.manage'])
  }

  private handleAuthorizationError(error: unknown, response: HttpContext['response']) {
    if (error instanceof AlertAuthorizationError) {
      return response.status(error.status).send({ message: error.message })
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
