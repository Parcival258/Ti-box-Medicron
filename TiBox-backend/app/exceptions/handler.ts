import app from '@adonisjs/core/services/app'
import SystemErrorLogService from '#services/system/system_error_log_service'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  private systemErrorLogService = new SystemErrorLogService()

  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (error && typeof error === 'object' && 'code' in error && error.code === '22P02') {
      return ctx.response.badRequest({ message: 'Invalid identifier format' })
    }

    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    await this.systemErrorLogService.record(error, ctx).catch(() => undefined)

    return super.report(error, ctx)
  }
}
