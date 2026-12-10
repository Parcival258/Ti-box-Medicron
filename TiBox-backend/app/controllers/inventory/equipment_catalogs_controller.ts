import EquipmentCatalogService from '#services/inventory/equipment_catalog_service'
import type { HttpContext } from '@adonisjs/core/http'

export default class EquipmentCatalogsController {
  private catalogService = new EquipmentCatalogService()

  async index({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    await user.load('role')

    return this.catalogService.getCatalogs({
      includeUserDirectory: user.role?.slug !== 'user',
    })
  }
}
