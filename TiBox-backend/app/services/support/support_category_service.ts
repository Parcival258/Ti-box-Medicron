import SupportCategory from '#models/support_category'
import SupportSubtype, { type SupportTicketPriority } from '#models/support_subtype'

export class SupportValidationError extends Error {
  constructor(public errors: Record<string, string[]>) {
    super('Support validation failed')
  }
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}

export type CreateCategoryPayload = {
  color?: string | null
  description?: string | null
  isActive?: boolean
  name: string
  slug?: string
  sortOrder?: number
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>

export type CreateSubtypePayload = {
  categoryId: string
  defaultPriority?: SupportTicketPriority
  description?: string | null
  isActive?: boolean
  name: string
  slug?: string
  sortOrder?: number
}

export type UpdateSubtypePayload = Partial<CreateSubtypePayload>

export default class SupportCategoryService {
  listCategories(includeInactive = false) {
    const query = SupportCategory.query()
      .preload('subtypes', (subtypesQuery) => {
        if (!includeInactive) {
          subtypesQuery.where('is_active', true)
        }
        subtypesQuery.orderBy('sort_order', 'asc').orderBy('name', 'asc')
      })
      .orderBy('sort_order', 'asc')
      .orderBy('name', 'asc')

    if (!includeInactive) {
      query.where('is_active', true)
    }

    return query
  }

  async createCategory(payload: CreateCategoryPayload) {
    const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name)

    if (!slug) {
      throw new SupportValidationError({ name: ['El nombre debe generar un slug válido'] })
    }

    const existing = await SupportCategory.findBy('slug', slug)
    if (existing) {
      throw new SupportValidationError({ slug: ['Ya existe una categoría con ese identificador'] })
    }

    const category = await SupportCategory.create({
      name: payload.name,
      slug,
      description: payload.description ?? null,
      color: payload.color ?? 'cyan',
      isActive: payload.isActive ?? true,
      sortOrder: payload.sortOrder ?? 0,
    })

    await category.load('subtypes')
    return category
  }

  async updateCategory(id: string, payload: UpdateCategoryPayload) {
    const category = await SupportCategory.find(id)
    if (!category) {
      return null
    }

    if (payload.slug !== undefined) {
      const nextSlug = slugify(payload.slug)
      if (!nextSlug) {
        throw new SupportValidationError({ slug: ['El slug es inválido'] })
      }
      const existing = await SupportCategory.query()
        .where('slug', nextSlug)
        .whereNot('id', id)
        .first()
      if (existing) {
        throw new SupportValidationError({ slug: ['Ya existe otra categoría con ese slug'] })
      }
      category.slug = nextSlug
    }

    if (payload.name !== undefined) category.name = payload.name
    if (payload.description !== undefined) category.description = payload.description
    if (payload.color !== undefined) category.color = payload.color
    if (payload.isActive !== undefined) category.isActive = payload.isActive
    if (payload.sortOrder !== undefined) category.sortOrder = payload.sortOrder

    await category.save()
    await category.load('subtypes', (subtypesQuery) => {
      subtypesQuery.orderBy('sort_order', 'asc').orderBy('name', 'asc')
    })
    return category
  }

  async createSubtype(payload: CreateSubtypePayload) {
    const category = await SupportCategory.find(payload.categoryId)
    if (!category) {
      throw new SupportValidationError({ categoryId: ['La categoría no existe'] })
    }

    const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name)
    if (!slug) {
      throw new SupportValidationError({ name: ['El nombre debe generar un slug válido'] })
    }

    const existing = await SupportSubtype.query()
      .where('category_id', payload.categoryId)
      .where('slug', slug)
      .first()

    if (existing) {
      throw new SupportValidationError({
        slug: ['Ya existe un subtipo con ese identificador en la categoría'],
      })
    }

    return SupportSubtype.create({
      categoryId: payload.categoryId,
      name: payload.name,
      slug,
      description: payload.description ?? null,
      defaultPriority: payload.defaultPriority ?? 'medium',
      isActive: payload.isActive ?? true,
      sortOrder: payload.sortOrder ?? 0,
    })
  }

  async updateSubtype(id: string, payload: UpdateSubtypePayload) {
    const subtype = await SupportSubtype.find(id)
    if (!subtype) {
      return null
    }

    const targetCategoryId = payload.categoryId ?? subtype.categoryId
    if (payload.categoryId) {
      const category = await SupportCategory.find(payload.categoryId)
      if (!category) {
        throw new SupportValidationError({ categoryId: ['La categoría no existe'] })
      }
      subtype.categoryId = payload.categoryId
    }

    if (payload.slug !== undefined) {
      const nextSlug = slugify(payload.slug)
      if (!nextSlug) {
        throw new SupportValidationError({ slug: ['El slug es inválido'] })
      }
      const existing = await SupportSubtype.query()
        .where('category_id', targetCategoryId)
        .where('slug', nextSlug)
        .whereNot('id', id)
        .first()
      if (existing) {
        throw new SupportValidationError({
          slug: ['Ya existe otro subtipo con ese slug en la categoría'],
        })
      }
      subtype.slug = nextSlug
    }

    if (payload.name !== undefined) subtype.name = payload.name
    if (payload.description !== undefined) subtype.description = payload.description
    if (payload.defaultPriority !== undefined) subtype.defaultPriority = payload.defaultPriority
    if (payload.isActive !== undefined) subtype.isActive = payload.isActive
    if (payload.sortOrder !== undefined) subtype.sortOrder = payload.sortOrder

    await subtype.save()
    return subtype
  }
}
