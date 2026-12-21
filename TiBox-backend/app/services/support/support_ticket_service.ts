import Equipment from '#models/equipment'
import Headquarter from '#models/headquarter'
import Location from '#models/location'
import SupportCategory from '#models/support_category'
import SupportSubtype, { type SupportTicketPriority } from '#models/support_subtype'
import SupportTicket, {
  type SupportTicketSource,
  type SupportTicketStatus,
} from '#models/support_ticket'
import User from '#models/user'
import AuditService, { type AuditContext } from '#services/audit/audit_service'
import FailureReportService from '#services/inventory/failure_report_service'
import AttachmentStorageService from '#services/storage/attachment_storage_service'
import type {
  AiAnalyzeResponse,
  AiCatalogContext,
} from '#services/support/ai_service_client'
import { SupportValidationError } from '#services/support/support_category_service'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'
import { randomUUID } from 'node:crypto'

export type ListSupportTicketsFilters = {
  categoryId?: string
  equipmentId?: string
  from?: string
  handledBy?: string
  headquarterId?: string
  includeDiscarded?: boolean
  locationId?: string
  page?: number
  perPage?: number
  priority?: SupportTicketPriority
  search?: string
  source?: SupportTicketSource
  status?: SupportTicketStatus
  subtypeId?: string
  to?: string
}

export type SupportTicketInput = {
  categoryId?: string | null
  durationMinutes?: number | null
  equipmentId?: string | null
  handledBy?: string | null
  headquarterId?: string | null
  locationId?: string | null
  occurredAt?: string | null
  priority?: SupportTicketPriority
  problemSummary?: string
  requesterName?: string | null
  requesterUserId?: string | null
  resolutionSummary?: string | null
  resolvedAt?: string | null
  source?: SupportTicketSource
  status?: SupportTicketStatus
  subtypeId?: string | null
  title?: string
}

export type CreateFromAiOptions = {
  analysis: AiAnalyzeResponse
  audio?: {
    buffer: Buffer
    fileName: string
    mimeType: string
    sizeBytes: number
  } | null
  audit?: AuditContext
  handledBy?: string | null
  messageSentAt?: string | null
  occurredAt?: string | null
  source: SupportTicketSource
  status?: SupportTicketStatus
  telegramChatId?: string | null
  telegramMessageId?: string | null
}

function normalizeMatch(value: string | null | undefined) {
  if (!value) {
    return ''
  }

  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function getSupportTimeZone(): string {
  return process.env.APP_TIMEZONE?.trim() || 'America/Bogota'
}

export function parseSupportDateTime(
  value: string | null | undefined,
  options?: { fallbackForDateOnly?: DateTime }
): DateTime | null {
  if (!value) {
    return null
  }

  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const timeZone = getSupportTimeZone()
  let parsed: DateTime
  if (/^(\d{4})-(\d{2})-(\d{2})$/.test(trimmed)) {
    parsed = DateTime.fromISO(trimmed, { zone: timeZone })
    if (parsed.isValid && options?.fallbackForDateOnly) {
      const ref = options.fallbackForDateOnly.setZone(timeZone)
      parsed = parsed.set({
        hour: ref.hour,
        minute: ref.minute,
        second: ref.second,
        millisecond: 0,
      })
    }
  } else if (/(Z|[+-]\d{2}:?\d{2})$/i.test(trimmed)) {
    parsed = DateTime.fromISO(trimmed)
  } else {
    parsed = DateTime.fromISO(trimmed, { zone: timeZone })
  }

  if (!parsed.isValid || parsed.year < 2020 || parsed.year > 2100) {
    return null
  }

  return parsed
}

export function resolveAiOccurredAt(options: {
  explicitOccurredAt?: string | null
  extractedOccurredAt?: string | null
  messageSentAt?: string | null
  now?: DateTime
}): DateTime {
  const fallbackNow = options.now ?? DateTime.local()
  const sentAt = parseSupportDateTime(options.messageSentAt) ?? fallbackNow

  return (
    parseSupportDateTime(options.explicitOccurredAt, { fallbackForDateOnly: sentAt }) ??
    parseSupportDateTime(options.extractedOccurredAt, { fallbackForDateOnly: sentAt }) ??
    sentAt
  )
}

export default class SupportTicketService {
  private auditService = new AuditService()
  private storageService = new AttachmentStorageService()

  async list(filters: ListSupportTicketsFilters) {
    const query = SupportTicket.query()
      .whereNull('deleted_at')
      .preload('category')
      .preload('subtype')
      .preload('headquarter')
      .preload('location')
      .preload('equipment')
      .preload('handler')
      .preload('requesterUser')
      .orderBy('occurred_at', 'desc')
      .orderBy('created_at', 'desc')

    if (!filters.includeDiscarded && filters.status !== 'discarded') {
      query.whereNot('status', 'discarded')
    }

    if (filters.status) query.where('status', filters.status)
    if (filters.priority) query.where('priority', filters.priority)
    if (filters.source) query.where('source', filters.source)
    if (filters.categoryId) query.where('category_id', filters.categoryId)
    if (filters.subtypeId) query.where('subtype_id', filters.subtypeId)
    if (filters.headquarterId) query.where('headquarter_id', filters.headquarterId)
    if (filters.locationId) query.where('location_id', filters.locationId)
    if (filters.equipmentId) query.where('equipment_id', filters.equipmentId)
    if (filters.handledBy) query.where('handled_by', filters.handledBy)

    const fromDate = parseSupportDateTime(filters.from)
    if (fromDate) {
      query.where('occurred_at', '>=', fromDate.startOf('day').toSQL()!)
    }

    const toDate = parseSupportDateTime(filters.to)
    if (toDate) {
      query.where('occurred_at', '<=', toDate.endOf('day').toSQL()!)
    }

    if (filters.search) {
      const term = `%${filters.search.trim()}%`
      query.where((builder) => {
        builder
          .whereILike('title', term)
          .orWhereILike('problem_summary', term)
          .orWhereILike('resolution_summary', term)
          .orWhereILike('requester_name', term)
          .orWhereILike('raw_transcript', term)
      })
    }

    const [paginated, draftRow] = await Promise.all([
      query.paginate(filters.page ?? 1, filters.perPage ?? 20),
      db
        .from('support_tickets')
        .whereNull('deleted_at')
        .where('status', 'draft')
        .count('* as total')
        .first(),
    ])

    const serialized = paginated.toJSON()

    return {
      ...serialized,
      draftCount: Number(draftRow?.total ?? 0),
    }
  }

  find(id: string) {
    return SupportTicket.query()
      .where('id', id)
      .whereNull('deleted_at')
      .preload('category')
      .preload('subtype')
      .preload('headquarter')
      .preload('location')
      .preload('equipment')
      .preload('requesterUser')
      .preload('handler')
      .preload('creator')
      .preload('failureReport')
      .preload('maintenanceRecord')
      .first()
  }

  async create(payload: SupportTicketInput, audit?: AuditContext) {
    await this.validateReferences(payload)

    const status: SupportTicketStatus = payload.status ?? 'open'
    let occurredAt: DateTime
    if (typeof payload.occurredAt === 'string' && payload.occurredAt.trim()) {
      const parsed = parseSupportDateTime(payload.occurredAt)
      if (!parsed) {
        throw new SupportValidationError({
          occurredAt: ['La fecha y hora de realización no es válida'],
        })
      }
      occurredAt = parsed
    } else {
      occurredAt = DateTime.local()
    }
    const resolvedAt =
      status === 'resolved' ? (parseSupportDateTime(payload.resolvedAt) ?? DateTime.local()) : null

    const ticket = await SupportTicket.create({
      title: payload.title!,
      problemSummary: payload.problemSummary!,
      resolutionSummary: payload.resolutionSummary ?? null,
      categoryId: payload.categoryId ?? null,
      subtypeId: payload.subtypeId ?? null,
      priority: payload.priority ?? 'medium',
      status,
      source: payload.source ?? 'manual',
      headquarterId: payload.headquarterId ?? null,
      locationId: payload.locationId ?? null,
      equipmentId: payload.equipmentId ?? null,
      requesterUserId: payload.requesterUserId ?? null,
      requesterName: payload.requesterName ?? null,
      handledBy: payload.handledBy ?? audit?.userId ?? null,
      createdBy: audit?.userId ?? payload.handledBy ?? null,
      durationMinutes: payload.durationMinutes ?? null,
      occurredAt,
      resolvedAt,
    })

    await this.auditService.record({
      ...audit,
      action: 'support_ticket.created',
      entityType: 'support_ticket',
      entityId: ticket.id,
      newValues: ticket.$attributes,
    })

    return this.find(ticket.id)
  }

  async update(id: string, payload: SupportTicketInput, audit?: AuditContext) {
    const ticket = await SupportTicket.query().where('id', id).whereNull('deleted_at').first()
    if (!ticket) {
      return null
    }

    await this.validateReferences({
      categoryId: payload.categoryId === undefined ? ticket.categoryId : payload.categoryId,
      subtypeId: payload.subtypeId === undefined ? ticket.subtypeId : payload.subtypeId,
      headquarterId:
        payload.headquarterId === undefined ? ticket.headquarterId : payload.headquarterId,
      locationId: payload.locationId === undefined ? ticket.locationId : payload.locationId,
      equipmentId: payload.equipmentId === undefined ? ticket.equipmentId : payload.equipmentId,
      requesterUserId:
        payload.requesterUserId === undefined ? ticket.requesterUserId : payload.requesterUserId,
      handledBy: payload.handledBy === undefined ? ticket.handledBy : payload.handledBy,
    })

    const oldValues = { ...ticket.$attributes }
    const nextStatus = payload.status ?? ticket.status

    ticket.merge({
      ...(payload.title !== undefined ? { title: payload.title } : {}),
      ...(payload.problemSummary !== undefined ? { problemSummary: payload.problemSummary } : {}),
      ...(payload.resolutionSummary !== undefined
        ? { resolutionSummary: payload.resolutionSummary }
        : {}),
      ...(payload.categoryId !== undefined ? { categoryId: payload.categoryId } : {}),
      ...(payload.subtypeId !== undefined ? { subtypeId: payload.subtypeId } : {}),
      ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
      ...(payload.status !== undefined ? { status: payload.status } : {}),
      ...(payload.headquarterId !== undefined ? { headquarterId: payload.headquarterId } : {}),
      ...(payload.locationId !== undefined ? { locationId: payload.locationId } : {}),
      ...(payload.equipmentId !== undefined ? { equipmentId: payload.equipmentId } : {}),
      ...(payload.requesterUserId !== undefined
        ? { requesterUserId: payload.requesterUserId }
        : {}),
      ...(payload.requesterName !== undefined ? { requesterName: payload.requesterName } : {}),
      ...(payload.handledBy !== undefined ? { handledBy: payload.handledBy } : {}),
      ...(payload.durationMinutes !== undefined
        ? { durationMinutes: payload.durationMinutes }
        : {}),
    })

    if (payload.occurredAt !== undefined) {
      if (payload.occurredAt === null || payload.occurredAt.trim() === '') {
        ticket.occurredAt = ticket.createdAt
      } else {
        const parsed = parseSupportDateTime(payload.occurredAt)
        if (!parsed) {
          throw new SupportValidationError({
            occurredAt: ['La fecha y hora de realización no es válida'],
          })
        }
        ticket.occurredAt = parsed
      }
    }

    if (nextStatus === 'resolved') {
      ticket.resolvedAt =
        parseSupportDateTime(payload.resolvedAt) ?? ticket.resolvedAt ?? DateTime.local()
    } else if (payload.status !== undefined) {
      ticket.resolvedAt = null
    }

    await ticket.save()

    await this.auditService.record({
      ...audit,
      action: 'support_ticket.updated',
      entityType: 'support_ticket',
      entityId: ticket.id,
      oldValues,
      newValues: ticket.$attributes,
    })

    return this.find(ticket.id)
  }

  confirm(id: string, payload: SupportTicketInput, audit?: AuditContext) {
    return this.update(
      id,
      {
        ...payload,
        status: payload.status ?? 'resolved',
      },
      audit
    )
  }

  resolve(
    id: string,
    payload: { durationMinutes?: number | null; resolutionSummary?: string | null },
    audit?: AuditContext
  ) {
    return this.update(
      id,
      {
        status: 'resolved',
        ...(payload.resolutionSummary !== undefined
          ? { resolutionSummary: payload.resolutionSummary }
          : {}),
        ...(payload.durationMinutes !== undefined
          ? { durationMinutes: payload.durationMinutes }
          : {}),
      },
      audit
    )
  }

  async discard(id: string, audit?: AuditContext) {
    const ticket = await SupportTicket.query().where('id', id).whereNull('deleted_at').first()
    if (!ticket) {
      return null
    }

    const oldValues = { ...ticket.$attributes }
    ticket.status = 'discarded'
    ticket.deletedAt = DateTime.local()
    await ticket.save()

    await this.auditService.record({
      ...audit,
      action: 'support_ticket.discarded',
      entityType: 'support_ticket',
      entityId: ticket.id,
      oldValues,
      newValues: ticket.$attributes,
    })

    return true
  }

  async escalateToFailure(id: string, audit?: AuditContext) {
    const ticket = await this.find(id)
    if (!ticket) {
      return null
    }

    if (!ticket.equipmentId) {
      throw new SupportValidationError({
        equipmentId: ['Para escalar a reporte de falla debes asociar primero un equipo del inventario'],
      })
    }

    if (ticket.failureReportId) {
      return {
        ticket,
        alreadyEscalated: true,
      }
    }

    const failureService = new FailureReportService()
    const failureReport = await failureService.create(
      {
        equipmentId: ticket.equipmentId,
        reportedBy: ticket.requesterUserId ?? ticket.handledBy ?? audit?.userId ?? null,
        title: ticket.title.slice(0, 150),
        description: `${ticket.problemSummary}${ticket.resolutionSummary ? `\n\nAcción previa: ${ticket.resolutionSummary}` : ''}`,
        priority: ticket.priority,
        status: 'open',
      },
      audit
    )

    if (failureReport) {
      ticket.failureReportId = failureReport.id
      await ticket.save()
    }

    return {
      ticket: await this.find(ticket.id),
      alreadyEscalated: false,
    }
  }

  resolveAudioPath(ticket: SupportTicket) {
    if (!ticket.audioFilePath) {
      return null
    }

    return this.storageService.resolvePath(ticket.audioFilePath)
  }

  async buildAiCatalogContext(): Promise<AiCatalogContext> {
    const [categories, headquarters, locations, users, equipment] = await Promise.all([
      SupportCategory.query()
        .where('is_active', true)
        .preload('subtypes', (q) => q.where('is_active', true).orderBy('sort_order', 'asc'))
        .orderBy('sort_order', 'asc'),
      Headquarter.query().where('is_active', true).orderBy('name', 'asc'),
      Location.query().where('is_active', true).orderBy('area', 'asc'),
      User.query().where('is_active', true).whereNull('deleted_at').orderBy('name', 'asc').limit(250),
      Equipment.query()
        .whereNull('deleted_at')
        .whereNot('status', 'retired')
        .orderBy('internal_code', 'asc')
        .limit(400),
    ])

    return {
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        subtypes: category.subtypes.map((subtype) => ({
          id: subtype.id,
          name: subtype.name,
          slug: subtype.slug,
          defaultPriority: subtype.defaultPriority,
        })),
      })),
      headquarters: headquarters.map((hq) => ({
        id: hq.id,
        name: hq.name,
      })),
      locations: locations.map((loc) => ({
        id: loc.id,
        headquarterId: loc.headquarterId,
        area: loc.area,
        floor: loc.floor,
        office: loc.office,
      })),
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        department: user.department,
      })),
      equipment: equipment.map((eq) => ({
        id: eq.id,
        internalCode: eq.internalCode,
        assetTag: eq.assetTag,
        type: eq.type,
        brand: eq.brand,
        model: eq.model,
        headquarterId: eq.headquarterId,
        locationId: eq.locationId,
        currentResponsibleId: eq.currentResponsibleId,
      })),
    }
  }

  async createFromAiAnalysis(options: CreateFromAiOptions) {
    const context = await this.buildAiCatalogContext()
    const extracted = options.analysis.extracted

    const matchedCategory = this.matchCategory(context, extracted.categorySlug)
    const matchedSubtype = this.matchSubtype(context, matchedCategory?.id ?? null, extracted.subtypeSlug)
    const matchedHeadquarter = this.matchHeadquarter(context, extracted.headquarterName)
    const matchedLocation = this.matchLocation(
      context,
      matchedHeadquarter?.id ?? null,
      extracted.locationHint
    )
    const matchedUser = this.matchUser(context, extracted.requesterName)
    const matchedEquipment = this.matchEquipment(
      context,
      extracted.equipmentHint,
      matchedUser?.id ?? null
    )

    const headquarterId =
      matchedHeadquarter?.id ?? matchedLocation?.headquarterId ?? matchedEquipment?.headquarterId ?? null
    const locationId = matchedLocation?.id ?? matchedEquipment?.locationId ?? null

    const ticketId = randomUUID()
    let audioFilePath: string | null = null

    if (options.audio && options.audio.buffer.length > 0) {
      audioFilePath = await this.storageService.saveBuffer(
        options.audio.buffer,
        options.audio.fileName,
        'support-tickets',
        ticketId
      )
    }

    const status: SupportTicketStatus = options.status ?? 'draft'
    const now = DateTime.local()
    const occurredAt = resolveAiOccurredAt({
      explicitOccurredAt: options.occurredAt,
      extractedOccurredAt: extracted.occurredAt,
      messageSentAt: options.messageSentAt,
      now,
    })

    const ticket = await SupportTicket.create({
      id: ticketId,
      title: (extracted.title || 'Caso registrado por voz').slice(0, 200),
      problemSummary: extracted.problemSummary || options.analysis.transcript || 'Caso registrado por voz',
      resolutionSummary: extracted.resolutionSummary ?? null,
      categoryId: matchedSubtype?.categoryId ?? matchedCategory?.id ?? null,
      subtypeId: matchedSubtype?.id ?? null,
      priority: extracted.priority ?? 'medium',
      status,
      source: options.source,
      headquarterId,
      locationId,
      equipmentId: matchedEquipment?.id ?? null,
      requesterUserId: matchedUser?.id ?? null,
      requesterName: matchedUser?.name ?? extracted.requesterName ?? null,
      handledBy: options.handledBy ?? options.audit?.userId ?? null,
      createdBy: options.audit?.userId ?? options.handledBy ?? null,
      durationMinutes:
        typeof extracted.durationMinutes === 'number' && extracted.durationMinutes >= 0
          ? Math.round(extracted.durationMinutes)
          : null,
      occurredAt,
      resolvedAt: status === 'resolved' ? now : null,
      rawTranscript: options.analysis.transcript || extracted.transcript || null,
      aiProvider: options.analysis.providerUsed,
      aiConfidence:
        typeof extracted.confidence === 'number'
          ? Math.max(0, Math.min(1, Number(extracted.confidence.toFixed(3))))
          : null,
      aiExtractedPayload: {
        ...extracted,
        fallbackUsed: options.analysis.fallbackUsed,
        fallbackReason: options.analysis.fallbackReason ?? null,
        latencyMs: options.analysis.latencyMs,
      },
      audioFilePath,
      audioFileName: options.audio?.fileName ?? null,
      audioMimeType: options.audio?.mimeType ?? null,
      audioSizeBytes: options.audio?.sizeBytes ?? null,
      telegramChatId: options.telegramChatId ?? null,
      telegramMessageId: options.telegramMessageId ?? null,
    })

    await this.auditService.record({
      ...options.audit,
      action: 'support_ticket.created_from_ai',
      entityType: 'support_ticket',
      entityId: ticket.id,
      newValues: {
        source: options.source,
        provider: options.analysis.providerUsed,
        status,
      },
    })

    return this.find(ticket.id)
  }

  private matchCategory(context: AiCatalogContext, hint: string | null) {
    const normalized = normalizeMatch(hint)
    if (!normalized) return null

    return (
      context.categories.find((c) => normalizeMatch(c.slug) === normalized) ??
      context.categories.find((c) => normalizeMatch(c.name) === normalized) ??
      context.categories.find(
        (c) => normalizeMatch(c.name).includes(normalized) || normalized.includes(normalizeMatch(c.slug))
      ) ??
      null
    )
  }

  private matchSubtype(context: AiCatalogContext, categoryId: string | null, hint: string | null) {
    const normalized = normalizeMatch(hint)
    if (!normalized) return null

    const candidates = context.categories.flatMap((category) =>
      category.subtypes.map((subtype) => ({
        ...subtype,
        categoryId: category.id,
      }))
    )

    const scoped = categoryId ? candidates.filter((s) => s.categoryId === categoryId) : candidates
    const pools = scoped.length > 0 ? [scoped, candidates] : [candidates]

    for (const pool of pools) {
      const exact =
        pool.find((s) => normalizeMatch(s.slug) === normalized) ??
        pool.find((s) => normalizeMatch(s.name) === normalized) ??
        pool.find(
          (s) =>
            normalizeMatch(s.name).includes(normalized) ||
            normalized.includes(normalizeMatch(s.slug))
        )

      if (exact) return exact
    }

    return null
  }

  private matchHeadquarter(context: AiCatalogContext, hint: string | null) {
    const normalized = normalizeMatch(hint)
    if (!normalized) return null

    return (
      context.headquarters.find((hq) => normalizeMatch(hq.name) === normalized) ??
      context.headquarters.find(
        (hq) =>
          normalizeMatch(hq.name).includes(normalized) ||
          normalized.includes(normalizeMatch(hq.name))
      ) ??
      null
    )
  }

  private matchLocation(
    context: AiCatalogContext,
    headquarterId: string | null,
    hint: string | null
  ) {
    const normalized = normalizeMatch(hint)
    if (!normalized) return null

    const pool = headquarterId
      ? context.locations.filter((loc) => loc.headquarterId === headquarterId)
      : context.locations

    const searchPool = pool.length > 0 ? pool : context.locations

    return (
      searchPool.find((loc) => {
        const label = normalizeMatch([loc.area, loc.office, loc.floor].filter(Boolean).join(' '))
        return label === normalized || normalizeMatch(loc.area) === normalized || normalizeMatch(loc.office) === normalized
      }) ??
      searchPool.find((loc) => {
        const label = normalizeMatch([loc.area, loc.office].filter(Boolean).join(' '))
        return label.includes(normalized) || (Boolean(loc.area) && normalized.includes(normalizeMatch(loc.area)))
      }) ??
      null
    )
  }

  private matchUser(context: AiCatalogContext, hint: string | null) {
    const normalized = normalizeMatch(hint)
    if (!normalized || normalized.length < 3) return null

    return (
      context.users.find((u) => normalizeMatch(u.name) === normalized) ??
      context.users.find(
        (u) =>
          normalizeMatch(u.name).includes(normalized) ||
          normalized.includes(normalizeMatch(u.name))
      ) ??
      null
    )
  }

  private matchEquipment(
    context: AiCatalogContext,
    hint: string | null,
    requesterUserId: string | null
  ) {
    const normalized = normalizeMatch(hint)
    if (normalized) {
      const byCode = context.equipment.find(
        (eq) =>
          normalizeMatch(eq.internalCode) === normalized ||
          normalizeMatch(eq.assetTag) === normalized ||
          normalized.includes(normalizeMatch(eq.internalCode))
      )
      if (byCode) return byCode
    }

    if (requesterUserId && normalized) {
      const userEquipment = context.equipment.filter(
        (eq) => eq.currentResponsibleId === requesterUserId
      )
      if (userEquipment.length === 1) {
        return userEquipment[0]
      }
      const matchedType = userEquipment.find((eq) =>
        normalized.includes(normalizeMatch(eq.type))
      )
      if (matchedType) return matchedType
    }

    return null
  }

  private async validateReferences(payload: {
    categoryId?: string | null
    equipmentId?: string | null
    handledBy?: string | null
    headquarterId?: string | null
    locationId?: string | null
    requesterUserId?: string | null
    subtypeId?: string | null
  }) {
    const errors: Record<string, string[]> = {}

    if (payload.categoryId) {
      const category = await SupportCategory.find(payload.categoryId)
      if (!category) {
        errors.categoryId = ['La categoría seleccionada no existe']
      }
    }

    if (payload.subtypeId) {
      const subtype = await SupportSubtype.find(payload.subtypeId)
      if (!subtype) {
        errors.subtypeId = ['El subtipo seleccionado no existe']
      } else if (payload.categoryId && subtype.categoryId !== payload.categoryId) {
        errors.subtypeId = ['El subtipo no pertenece a la categoría seleccionada']
      }
    }

    if (payload.headquarterId) {
      const hq = await Headquarter.find(payload.headquarterId)
      if (!hq) {
        errors.headquarterId = ['La sede seleccionada no existe']
      }
    }

    if (payload.locationId) {
      const location = await Location.find(payload.locationId)
      if (!location) {
        errors.locationId = ['La ubicación seleccionada no existe']
      } else if (payload.headquarterId && location.headquarterId !== payload.headquarterId) {
        errors.locationId = ['La ubicación no pertenece a la sede seleccionada']
      }
    }

    if (payload.equipmentId) {
      const eq = await Equipment.query().where('id', payload.equipmentId).whereNull('deleted_at').first()
      if (!eq) {
        errors.equipmentId = ['El equipo seleccionado no existe']
      }
    }

    for (const [field, userId] of [
      ['requesterUserId', payload.requesterUserId],
      ['handledBy', payload.handledBy],
    ] as const) {
      if (userId) {
        const user = await User.query().where('id', userId).whereNull('deleted_at').first()
        if (!user) {
          errors[field] = ['El usuario seleccionado no existe']
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      throw new SupportValidationError(errors)
    }
  }
}
