import SystemErrorLogService from '#services/system/system_error_log_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class SystemLogsController {
  private systemErrorLogService = new SystemErrorLogService()

  async errors({ request, serialize }: HttpContext) {
    const limit = Number(request.input('limit', 200))
    const result = await this.systemErrorLogService.read(Number.isFinite(limit) ? limit : 200)

    return serialize(result)
  }

  async settings({ serialize }: HttpContext) {
    return serialize(await this.systemErrorLogService.settings())
  }

  async updateSettings({ request, response, serialize }: HttpContext) {
    const enabled = request.input('enabled')

    if (typeof enabled !== 'boolean') {
      return response.badRequest({ message: 'El campo enabled debe ser booleano' })
    }

    return serialize(await this.systemErrorLogService.updateSettings({ enabled }))
  }

  async clearErrors({ serialize }: HttpContext) {
    const file = await this.systemErrorLogService.clear()

    return serialize({
      file,
      message: 'Logs del sistema limpiados correctamente',
    })
  }
}
