import SupportCategoryService, {
  SupportValidationError,
} from '#services/support/support_category_service'
import {
  createSupportCategoryValidator,
  createSupportSubtypeValidator,
  updateSupportCategoryValidator,
  updateSupportSubtypeValidator,
} from '#validators/support'
import type { HttpContext } from '@adonisjs/core/http'

export default class SupportCategoriesController {
  private categoryService = new SupportCategoryService()

  async index({ request }: HttpContext) {
    const includeInactive = request.qs().includeInactive === 'true'
    return this.categoryService.listCategories(includeInactive)
  }

  async storeCategory({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createSupportCategoryValidator)

    try {
      const category = await this.categoryService.createCategory(payload)
      return response.created(category)
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async updateCategory({ params, request, response }: HttpContext) {
    const payload = await request.validateUsing(updateSupportCategoryValidator)

    try {
      const category = await this.categoryService.updateCategory(params.id, payload)
      if (!category) {
        return response.notFound({ message: 'Categoría no encontrada' })
      }
      return category
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async storeSubtype({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createSupportSubtypeValidator)

    try {
      const subtype = await this.categoryService.createSubtype(payload)
      return response.created(subtype)
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  async updateSubtype({ params, request, response }: HttpContext) {
    const payload = await request.validateUsing(updateSupportSubtypeValidator)

    try {
      const subtype = await this.categoryService.updateSubtype(params.id, payload)
      if (!subtype) {
        return response.notFound({ message: 'Subtipo no encontrado' })
      }
      return subtype
    } catch (error) {
      return this.handleError(error, response)
    }
  }

  private handleError(error: unknown, response: HttpContext['response']) {
    if (error instanceof SupportValidationError) {
      return response.unprocessableEntity({
        message: error.message,
        errors: error.errors,
      })
    }

    throw error
  }
}
