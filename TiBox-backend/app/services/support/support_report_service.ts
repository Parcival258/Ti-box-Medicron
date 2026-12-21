import SupportTicket, {
  type SupportTicketSource,
  type SupportTicketStatus,
} from '#models/support_ticket'
import type { SupportTicketPriority } from '#models/support_subtype'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

export type SupportDashboardFilters = {
  categoryId?: string
  days?: number
  from?: string
  handledBy?: string
  headquarterId?: string
  to?: string
}

export type SupportReportPeriodType = 'month' | 'quarter' | 'year' | 'custom'

export type SupportReportFilters = {
  categoryId?: string
  from?: string
  handledBy?: string
  headquarterId?: string
  month?: number
  periodType?: SupportReportPeriodType
  quarter?: number
  source?: SupportTicketSource
  to?: string
  year?: number
}

type DateRange = {
  from: DateTime
  label: string
  previousFrom: DateTime
  previousTo: DateTime
  to: DateTime
}

const MONTH_NAMES_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const DAY_NAMES_ES = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
]

const SOURCE_LABELS: Record<SupportTicketSource, string> = {
  manual: 'Registro manual',
  voice_pwa: 'Voz en TiBox (PWA)',
  telegram_voice: 'Nota de voz Telegram',
  telegram_text: 'Texto Telegram',
}

const PRIORITY_LABELS: Record<SupportTicketPriority, string> = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
}

const STATUS_LABELS: Record<SupportTicketStatus, string> = {
  draft: 'Borrador',
  open: 'Abierto',
  in_progress: 'En progreso',
  resolved: 'Resuelto',
  discarded: 'Descartado',
}

function getSupportTimeZone(): string {
  return process.env.APP_TIMEZONE?.trim() || 'America/Bogota'
}

export function effectiveMinutes(ticket: SupportTicket): number | null {
  if (typeof ticket.durationMinutes === 'number' && ticket.durationMinutes >= 0) {
    return ticket.durationMinutes
  }

  const isBackdated = Boolean(
    ticket.createdAt &&
      ticket.occurredAt &&
      ticket.createdAt.diff(ticket.occurredAt, 'minutes').minutes > 5
  )

  if (!isBackdated && ticket.status === 'resolved' && ticket.resolvedAt && ticket.occurredAt) {
    const diff = ticket.resolvedAt.diff(ticket.occurredAt, 'minutes').minutes
    if (Number.isFinite(diff) && diff >= 0) {
      return Math.max(1, Math.round(diff))
    }
  }

  return null
}

function average(values: number[]): number {
  if (values.length === 0) return 0
  return Math.round((values.reduce((acc, v) => acc + v, 0) / values.length) * 10) / 10
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10
  }
  return Math.round(sorted[mid] * 10) / 10
}

function percent(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((part / total) * 1000) / 10
}

function deltaPercent(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null
  }
  return Math.round(((current - previous) / previous) * 1000) / 10
}

function escapeCsvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  const sanitized = /^[=+\-@]/.test(text) ? `'${text}` : text
  return `"${sanitized.replace(/"/g, '""')}"`
}

export default class SupportReportService {
  async dashboard(filters: SupportDashboardFilters) {
    const now = DateTime.local()
    const days = filters.days ?? 30
    const parsedFrom = filters.from ? DateTime.fromISO(filters.from) : null
    const parsedTo = filters.to ? DateTime.fromISO(filters.to) : null

    const from =
      parsedFrom && parsedFrom.isValid
        ? parsedFrom.startOf('day')
        : now.minus({ days: Math.max(1, days) - 1 }).startOf('day')
    const to = parsedTo && parsedTo.isValid ? parsedTo.endOf('day') : now.endOf('day')
    const spanDays = Math.max(1, Math.round(to.diff(from, 'days').days))

    const range: DateRange = {
      from,
      to,
      label: `Últimos ${spanDays} días`,
      previousFrom: from.minus({ days: spanDays }).startOf('day'),
      previousTo: from.minus({ milliseconds: 1 }),
    }

    const [tickets, prevCount, draftTickets, recentTickets] = await Promise.all([
      this.fetchTicketsInRange(range.from, range.to, filters),
      this.countTicketsInRange(range.previousFrom, range.previousTo, filters),
      SupportTicket.query()
        .whereNull('deleted_at')
        .where('status', 'draft')
        .preload('category')
        .preload('subtype')
        .preload('headquarter')
        .preload('location')
        .preload('handler')
        .orderBy('created_at', 'desc')
        .limit(10),
      SupportTicket.query()
        .whereNull('deleted_at')
        .whereNot('status', 'discarded')
        .preload('category')
        .preload('subtype')
        .preload('headquarter')
        .preload('location')
        .preload('equipment')
        .preload('handler')
        .orderBy('occurred_at', 'desc')
        .limit(8),
    ])

    const metrics = this.computeMetrics(tickets, prevCount, range)

    return {
      range: {
        from: range.from.toISODate(),
        to: range.to.toISODate(),
        label: range.label,
      },
      ...metrics,
      draftTickets: draftTickets.map((t) => t.serialize()),
      recentTickets: recentTickets.map((t) => t.serialize()),
    }
  }

  async report(filters: SupportReportFilters) {
    const range = this.resolveReportRange(filters)

    const [tickets, prevTickets] = await Promise.all([
      this.fetchTicketsInRange(range.from, range.to, filters),
      this.fetchTicketsInRange(range.previousFrom, range.previousTo, filters),
    ])

    const prevDurations = prevTickets
      .map(effectiveMinutes)
      .filter((v): v is number => v !== null)

    const metrics = this.computeMetrics(tickets, prevTickets.length, range, average(prevDurations))
    const highlights = this.buildHighlights(metrics)
    const deterministicSummary = this.buildDeterministicSummary(range.label, metrics, highlights)

    return {
      period: {
        type: filters.periodType ?? 'quarter',
        label: range.label,
        from: range.from.toISODate(),
        to: range.to.toISODate(),
        previousFrom: range.previousFrom.toISODate(),
        previousTo: range.previousTo.toISODate(),
      },
      ...metrics,
      highlights,
      deterministicSummary,
      tickets: tickets.map((t) => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        title: t.title,
        problemSummary: t.problemSummary,
        resolutionSummary: t.resolutionSummary,
        status: t.status,
        statusLabel: STATUS_LABELS[t.status],
        priority: t.priority,
        priorityLabel: PRIORITY_LABELS[t.priority],
        source: t.source,
        sourceLabel: SOURCE_LABELS[t.source],
        categoryName: t.category?.name ?? 'Sin categoría',
        subtypeName: t.subtype?.name ?? 'Sin subtipo',
        headquarterName: t.headquarter?.name ?? 'Sin sede',
        locationLabel: [t.location?.area, t.location?.office].filter(Boolean).join(' · ') || 'Sin área',
        equipmentCode: t.equipment?.internalCode ?? null,
        requesterName: t.requesterUser?.name ?? t.requesterName ?? null,
        handlerName: t.handler?.name ?? 'Sin asignar',
        durationMinutes: effectiveMinutes(t),
        occurredAt: t.occurredAt.toISO(),
        createdAt: t.createdAt.toISO(),
        resolvedAt: t.resolvedAt?.toISO() ?? null,
      })),
    }
  }

  async exportCsv(filters: SupportReportFilters) {
    const report = await this.report(filters)
    const headers = [
      'Caso #',
      'Fecha realización',
      'Fecha registro',
      'Estado',
      'Prioridad',
      'Categoría',
      'Subtipo / Motivo',
      'Título',
      'Descripción del problema',
      'Solución aplicada',
      'Sede',
      'Área / Ubicación',
      'Equipo',
      'Solicitante',
      'Atendido por',
      'Duración (min)',
      'Canal de registro',
      'Fecha cierre',
    ]

    const timeZone = getSupportTimeZone()
    const rows = report.tickets.map((ticket) => [
      `#${ticket.ticketNumber}`,
      ticket.occurredAt
        ? DateTime.fromISO(ticket.occurredAt).setZone(timeZone).toFormat('yyyy-MM-dd HH:mm')
        : '',
      ticket.createdAt
        ? DateTime.fromISO(ticket.createdAt).setZone(timeZone).toFormat('yyyy-MM-dd HH:mm')
        : '',
      ticket.statusLabel,
      ticket.priorityLabel,
      ticket.categoryName,
      ticket.subtypeName,
      ticket.title,
      ticket.problemSummary,
      ticket.resolutionSummary ?? '',
      ticket.headquarterName,
      ticket.locationLabel,
      ticket.equipmentCode ?? '',
      ticket.requesterName ?? '',
      ticket.handlerName,
      ticket.durationMinutes ?? '',
      ticket.sourceLabel,
      ticket.resolvedAt
        ? DateTime.fromISO(ticket.resolvedAt).setZone(timeZone).toFormat('yyyy-MM-dd HH:mm')
        : '',
    ])

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ]

    return {
      filename: `informe-soporte-${report.period.from ?? 'periodo'}-a-${report.period.to ?? 'fin'}.csv`,
      content: `\uFEFF${csvLines.join('\r\n')}`,
    }
  }

  private resolveReportRange(filters: SupportReportFilters): DateRange {
    const now = DateTime.local()
    const periodType = filters.periodType ?? 'quarter'
    const year = filters.year ?? now.year

    if (periodType === 'custom' && filters.from && filters.to) {
      const fromParsed = DateTime.fromISO(filters.from)
      const toParsed = DateTime.fromISO(filters.to)
      if (fromParsed.isValid && toParsed.isValid) {
        const from = fromParsed.startOf('day')
        const to = toParsed.endOf('day')
        const days = Math.max(1, Math.round(to.diff(from, 'days').days))
        return {
          from,
          to,
          label: `Del ${from.toFormat('dd/MM/yyyy')} al ${to.toFormat('dd/MM/yyyy')}`,
          previousFrom: from.minus({ days }).startOf('day'),
          previousTo: from.minus({ milliseconds: 1 }),
        }
      }
    }

    if (periodType === 'month') {
      const month = filters.month ?? now.month
      const start = DateTime.local(year, month, 1).startOf('month')
      const end = start.endOf('month')
      const prevStart = start.minus({ months: 1 }).startOf('month')
      const prevEnd = prevStart.endOf('month')
      return {
        from: start,
        to: end,
        label: `${MONTH_NAMES_ES[month - 1]} ${year}`,
        previousFrom: prevStart,
        previousTo: prevEnd,
      }
    }

    if (periodType === 'year') {
      const start = DateTime.local(year, 1, 1).startOf('year')
      const end = start.endOf('year')
      const prevStart = start.minus({ years: 1 }).startOf('year')
      const prevEnd = prevStart.endOf('year')
      return {
        from: start,
        to: end,
        label: `Año ${year}`,
        previousFrom: prevStart,
        previousTo: prevEnd,
      }
    }

    const quarter = filters.quarter ?? Math.ceil(now.month / 3)
    const startMonth = (quarter - 1) * 3 + 1
    const start = DateTime.local(year, startMonth, 1).startOf('month')
    const end = start.plus({ months: 2 }).endOf('month')
    const prevStart = start.minus({ months: 3 }).startOf('month')
    const prevEnd = prevStart.plus({ months: 2 }).endOf('month')

    return {
      from: start,
      to: end,
      label: `Trimestre Q${quarter} ${year} (${MONTH_NAMES_ES[startMonth - 1]} - ${MONTH_NAMES_ES[startMonth + 1]})`,
      previousFrom: prevStart,
      previousTo: prevEnd,
    }
  }

  private async fetchTicketsInRange(
    from: DateTime,
    to: DateTime,
    filters: {
      categoryId?: string
      handledBy?: string
      headquarterId?: string
      source?: SupportTicketSource
    }
  ) {
    const query = SupportTicket.query()
      .whereNull('deleted_at')
      .whereNot('status', 'discarded')
      .where('occurred_at', '>=', from.toSQL()!)
      .where('occurred_at', '<=', to.toSQL()!)
      .preload('category')
      .preload('subtype')
      .preload('headquarter')
      .preload('location')
      .preload('equipment')
      .preload('handler')
      .preload('requesterUser')
      .orderBy('occurred_at', 'desc')

    if (filters.headquarterId) query.where('headquarter_id', filters.headquarterId)
    if (filters.handledBy) query.where('handled_by', filters.handledBy)
    if (filters.categoryId) query.where('category_id', filters.categoryId)
    if (filters.source) query.where('source', filters.source)

    return query
  }

  private async countTicketsInRange(
    from: DateTime,
    to: DateTime,
    filters: {
      categoryId?: string
      handledBy?: string
      headquarterId?: string
      source?: SupportTicketSource
    }
  ) {
    const query = db
      .from('support_tickets')
      .whereNull('deleted_at')
      .whereNot('status', 'discarded')
      .where('occurred_at', '>=', from.toSQL()!)
      .where('occurred_at', '<=', to.toSQL()!)

    if (filters.headquarterId) query.where('headquarter_id', filters.headquarterId)
    if (filters.handledBy) query.where('handled_by', filters.handledBy)
    if (filters.categoryId) query.where('category_id', filters.categoryId)
    if (filters.source) query.where('source', filters.source)

    const row = (await query.count('* as total').first()) as { total?: string | number } | null
    return Number(row?.total ?? 0)
  }

  private computeMetrics(
    tickets: SupportTicket[],
    previousTotal: number,
    range: DateRange,
    previousAvgMinutes?: number
  ) {
    const operationalTickets = tickets.filter((t) => t.status !== 'draft')
    const draftTickets = tickets.filter((t) => t.status === 'draft')
    const resolvedTickets = operationalTickets.filter((t) => t.status === 'resolved')
    const openTickets = operationalTickets.filter(
      (t) => t.status === 'open' || t.status === 'in_progress'
    )
    const escalatedTickets = operationalTickets.filter((t) => Boolean(t.failureReportId))

    const durations = operationalTickets
      .map(effectiveMinutes)
      .filter((v): v is number => v !== null)

    const totalMinutes = durations.reduce((acc, v) => acc + v, 0)
    const avgResolutionMinutes = average(durations)
    const medianResolutionMinutes = median(durations)

    const totalCount = operationalTickets.length

    // Weekly trend covering every week in range
    const weekMap = new Map<
      string,
      { durations: number[]; resolved: number; total: number; weekLabel: string; weekStart: string }
    >()
    let cursorWeek = range.from.startOf('week')
    const lastWeek = range.to.startOf('week')
    while (cursorWeek <= lastWeek) {
      const key = `${cursorWeek.weekYear}-W${String(cursorWeek.weekNumber).padStart(2, '0')}`
      weekMap.set(key, {
        weekStart: cursorWeek.toISODate()!,
        weekLabel: `Sem ${cursorWeek.weekNumber} (${cursorWeek.toFormat('dd/MM')})`,
        total: 0,
        resolved: 0,
        durations: [],
      })
      cursorWeek = cursorWeek.plus({ weeks: 1 })
    }

    // Monthly trend covering every month in range
    const monthMap = new Map<
      string,
      { durations: number[]; monthLabel: string; resolved: number; total: number }
    >()
    let cursorMonth = range.from.startOf('month')
    const lastMonth = range.to.startOf('month')
    while (cursorMonth <= lastMonth) {
      const key = cursorMonth.toFormat('yyyy-MM')
      const monthName = MONTH_NAMES_ES[cursorMonth.month - 1]
      monthMap.set(key, {
        monthLabel: `${monthName.charAt(0).toUpperCase()}${monthName.slice(1, 3)} ${cursorMonth.year}`,
        total: 0,
        resolved: 0,
        durations: [],
      })
      cursorMonth = cursorMonth.plus({ months: 1 })
    }

    const dayBuckets = DAY_NAMES_ES.map((label, index) => ({
      dayIndex: index + 1,
      dayLabel: label,
      count: 0,
    }))

    const categoryMap = new Map<
      string,
      {
        categoryId: string | null
        color: string
        count: number
        durations: number[]
        name: string
        subtypes: Map<
          string,
          { count: number; durations: number[]; name: string; subtypeId: string | null }
        >
      }
    >()

    const subtypeFlatMap = new Map<
      string,
      {
        categoryName: string
        count: number
        durations: number[]
        name: string
        subtypeId: string | null
      }
    >()

    const headquarterMap = new Map<
      string,
      { count: number; durations: number[]; headquarterId: string | null; name: string }
    >()

    const technicianMap = new Map<
      string,
      { count: number; durations: number[]; name: string; resolved: number; userId: string | null }
    >()

    const sourceMap = new Map<SupportTicketSource, number>([
      ['voice_pwa', 0],
      ['telegram_voice', 0],
      ['telegram_text', 0],
      ['manual', 0],
    ])

    const priorityMap = new Map<SupportTicketPriority, number>([
      ['low', 0],
      ['medium', 0],
      ['high', 0],
      ['critical', 0],
    ])

    const equipmentCountMap = new Map<
      string,
      { count: number; equipmentId: string; internalCode: string; label: string }
    >()

    const locationCountMap = new Map<
      string,
      { count: number; headquarterName: string; label: string; locationId: string }
    >()

    for (const ticket of operationalTickets) {
      const mins = effectiveMinutes(ticket)
      const occurred = ticket.occurredAt

      // Week
      const wStart = occurred.startOf('week')
      const wKey = `${wStart.weekYear}-W${String(wStart.weekNumber).padStart(2, '0')}`
      const wBucket = weekMap.get(wKey)
      if (wBucket) {
        wBucket.total += 1
        if (ticket.status === 'resolved') wBucket.resolved += 1
        if (mins !== null) wBucket.durations.push(mins)
      }

      // Month
      const mKey = occurred.toFormat('yyyy-MM')
      const mBucket = monthMap.get(mKey)
      if (mBucket) {
        mBucket.total += 1
        if (ticket.status === 'resolved') mBucket.resolved += 1
        if (mins !== null) mBucket.durations.push(mins)
      }

      // Day of week (Luxon weekday: 1=Mon..7=Sun)
      const dayBucket = dayBuckets[occurred.weekday - 1]
      if (dayBucket) dayBucket.count += 1

      // Category & subtype
      const catKey = ticket.categoryId ?? 'uncategorized'
      const catName = ticket.category?.name ?? 'Sin categoría'
      let catEntry = categoryMap.get(catKey)
      if (!catEntry) {
        catEntry = {
          categoryId: ticket.categoryId,
          name: catName,
          color: ticket.category?.color ?? 'slate',
          count: 0,
          durations: [],
          subtypes: new Map(),
        }
        categoryMap.set(catKey, catEntry)
      }
      catEntry.count += 1
      if (mins !== null) catEntry.durations.push(mins)

      const subKey = ticket.subtypeId ?? `none:${catKey}`
      const subName = ticket.subtype?.name ?? 'General / sin subtipo'
      let subEntry = catEntry.subtypes.get(subKey)
      if (!subEntry) {
        subEntry = {
          subtypeId: ticket.subtypeId,
          name: subName,
          count: 0,
          durations: [],
        }
        catEntry.subtypes.set(subKey, subEntry)
      }
      subEntry.count += 1
      if (mins !== null) subEntry.durations.push(mins)

      if (ticket.subtypeId) {
        const flatEntry = subtypeFlatMap.get(ticket.subtypeId) ?? {
          subtypeId: ticket.subtypeId,
          name: subName,
          categoryName: catName,
          count: 0,
          durations: [],
        }
        flatEntry.count += 1
        if (mins !== null) flatEntry.durations.push(mins)
        subtypeFlatMap.set(ticket.subtypeId, flatEntry)
      }

      // Headquarter
      const hqKey = ticket.headquarterId ?? 'no-hq'
      const hqEntry = headquarterMap.get(hqKey) ?? {
        headquarterId: ticket.headquarterId,
        name: ticket.headquarter?.name ?? 'Sin sede asignada',
        count: 0,
        durations: [],
      }
      hqEntry.count += 1
      if (mins !== null) hqEntry.durations.push(mins)
      headquarterMap.set(hqKey, hqEntry)

      // Technician
      const techKey = ticket.handledBy ?? 'unassigned'
      const techEntry = technicianMap.get(techKey) ?? {
        userId: ticket.handledBy,
        name: ticket.handler?.name ?? 'Sin asignar',
        count: 0,
        resolved: 0,
        durations: [],
      }
      techEntry.count += 1
      if (ticket.status === 'resolved') techEntry.resolved += 1
      if (mins !== null) techEntry.durations.push(mins)
      technicianMap.set(techKey, techEntry)

      // Source & priority
      sourceMap.set(ticket.source, (sourceMap.get(ticket.source) ?? 0) + 1)
      priorityMap.set(ticket.priority, (priorityMap.get(ticket.priority) ?? 0) + 1)

      // Recurring equipment
      if (ticket.equipment) {
        const eqEntry = equipmentCountMap.get(ticket.equipment.id) ?? {
          equipmentId: ticket.equipment.id,
          internalCode: ticket.equipment.internalCode,
          label: [ticket.equipment.type, ticket.equipment.brand, ticket.equipment.model]
            .filter(Boolean)
            .join(' '),
          count: 0,
        }
        eqEntry.count += 1
        equipmentCountMap.set(ticket.equipment.id, eqEntry)
      }

      // Recurring locations
      if (ticket.location) {
        const locEntry = locationCountMap.get(ticket.location.id) ?? {
          locationId: ticket.location.id,
          label:
            [ticket.location.area, ticket.location.office, ticket.location.floor]
              .filter(Boolean)
              .join(' · ') || 'Ubicación',
          headquarterName: ticket.headquarter?.name ?? '',
          count: 0,
        }
        locEntry.count += 1
        locationCountMap.set(ticket.location.id, locEntry)
      }
    }

    const weeklyTrend = Array.from(weekMap.entries()).map(([weekKey, item]) => ({
      weekKey,
      weekStart: item.weekStart,
      weekLabel: item.weekLabel,
      total: item.total,
      resolved: item.resolved,
      avgMinutes: average(item.durations),
    }))

    const monthlyTrend = Array.from(monthMap.entries()).map(([monthKey, item]) => ({
      monthKey,
      monthLabel: item.monthLabel,
      total: item.total,
      resolved: item.resolved,
      avgMinutes: average(item.durations),
    }))

    const byCategory = Array.from(categoryMap.values())
      .map((cat) => ({
        categoryId: cat.categoryId,
        name: cat.name,
        color: cat.color,
        count: cat.count,
        percentage: percent(cat.count, totalCount),
        avgMinutes: average(cat.durations),
        subtypes: Array.from(cat.subtypes.values())
          .map((sub) => ({
            subtypeId: sub.subtypeId,
            name: sub.name,
            count: sub.count,
            percentage: percent(sub.count, totalCount),
            avgMinutes: average(sub.durations),
          }))
          .sort((a, b) => b.count - a.count),
      }))
      .sort((a, b) => b.count - a.count)

    const topSubtypes = Array.from(subtypeFlatMap.values())
      .map((sub) => ({
        subtypeId: sub.subtypeId,
        name: sub.name,
        categoryName: sub.categoryName,
        count: sub.count,
        percentage: percent(sub.count, totalCount),
        avgMinutes: average(sub.durations),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12)

    const byHeadquarter = Array.from(headquarterMap.values())
      .map((hq) => ({
        headquarterId: hq.headquarterId,
        name: hq.name,
        count: hq.count,
        percentage: percent(hq.count, totalCount),
        avgMinutes: average(hq.durations),
      }))
      .sort((a, b) => b.count - a.count)

    const byTechnician = Array.from(technicianMap.values())
      .map((tech) => ({
        userId: tech.userId,
        name: tech.name,
        count: tech.count,
        resolved: tech.resolved,
        resolutionRate: percent(tech.resolved, tech.count),
        totalMinutes: tech.durations.reduce((acc, v) => acc + v, 0),
        avgMinutes: average(tech.durations),
      }))
      .sort((a, b) => b.count - a.count)

    const bySource = Array.from(sourceMap.entries()).map(([source, count]) => ({
      source,
      label: SOURCE_LABELS[source],
      count,
      percentage: percent(count, totalCount),
    }))

    const byPriority = Array.from(priorityMap.entries()).map(([priority, count]) => ({
      priority,
      label: PRIORITY_LABELS[priority],
      count,
      percentage: percent(count, totalCount),
    }))

    const recurringEquipment = Array.from(equipmentCountMap.values())
      .filter((item) => item.count >= 2)
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const recurringLocations = Array.from(locationCountMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    const weeklyAvg =
      weeklyTrend.length > 0
        ? Math.round((totalCount / weeklyTrend.length) * 10) / 10
        : totalCount

    return {
      summary: {
        totalTickets: totalCount,
        resolvedTickets: resolvedTickets.length,
        openTickets: openTickets.length,
        draftTickets: draftTickets.length,
        escalatedTickets: escalatedTickets.length,
        resolutionRate: percent(resolvedTickets.length, totalCount),
        avgResolutionMinutes,
        medianResolutionMinutes,
        totalHoursInvested: Math.round((totalMinutes / 60) * 10) / 10,
        weeklyAverageTickets: weeklyAvg,
        previousPeriodTotal: previousTotal,
        volumeDeltaPercent: deltaPercent(totalCount, previousTotal),
        avgTimeDeltaPercent:
          previousAvgMinutes !== undefined
            ? deltaPercent(avgResolutionMinutes, previousAvgMinutes)
            : null,
      },
      weeklyTrend,
      monthlyTrend,
      byDayOfWeek: dayBuckets,
      byCategory,
      topSubtypes,
      byHeadquarter,
      byTechnician,
      bySource,
      byPriority,
      recurringEquipment,
      recurringLocations,
    }
  }

  private buildHighlights(metrics: ReturnType<SupportReportService['computeMetrics']>) {
    const highlights: string[] = []

    for (const cat of metrics.byCategory.slice(0, 3)) {
      highlights.push(
        `${cat.count} caso${cat.count === 1 ? '' : 's'} de ${cat.name} (${cat.percentage}% del total, ${cat.avgMinutes} min promedio)`
      )
    }

    for (const sub of metrics.topSubtypes.slice(0, 4)) {
      highlights.push(
        `${sub.count} caso${sub.count === 1 ? '' : 's'} de ${sub.name} (${sub.categoryName})`
      )
    }

    if (metrics.weeklyTrend.length > 0) {
      const peakWeek = [...metrics.weeklyTrend].sort((a, b) => b.total - a.total)[0]
      if (peakWeek && peakWeek.total > 0) {
        highlights.push(
          `Semana con mayor demanda: ${peakWeek.weekLabel} con ${peakWeek.total} caso${peakWeek.total === 1 ? '' : 's'}`
        )
      }
    }

    if (metrics.recurringEquipment.length > 0) {
      const topEq = metrics.recurringEquipment[0]
      highlights.push(
        `Equipo con mayor reincidencia: ${topEq.internalCode} (${topEq.label}) con ${topEq.count} atenciones`
      )
    }

    return highlights
  }

  private buildDeterministicSummary(
    periodLabel: string,
    metrics: ReturnType<SupportReportService['computeMetrics']>,
    highlights: string[]
  ) {
    const { summary } = metrics

    if (summary.totalTickets === 0) {
      return `Durante ${periodLabel} no se registraron casos de soporte confirmados con los filtros seleccionados.`
    }

    const parts = [
      `Durante ${periodLabel} se atendieron ${summary.totalTickets} casos de soporte técnico (${summary.resolvedTickets} resueltos, equivalente al ${summary.resolutionRate}% de resolución), con un promedio de ${summary.weeklyAverageTickets} casos por semana.`,
      `El tiempo promedio de solución fue de ${summary.avgResolutionMinutes} minutos (mediana de ${summary.medianResolutionMinutes} minutos), acumulando ${summary.totalHoursInvested} horas totales dedicadas a soporte.`,
    ]

    if (summary.volumeDeltaPercent !== null) {
      const direction = summary.volumeDeltaPercent >= 0 ? 'aumento' : 'disminución'
      parts.push(
        `Frente al periodo anterior (${summary.previousPeriodTotal} casos), se registró un ${direction} del ${Math.abs(summary.volumeDeltaPercent)}% en el volumen de atenciones.`
      )
    }

    if (highlights.length > 0) {
      parts.push(`Principales hallazgos: ${highlights.slice(0, 3).join('; ')}.`)
    }

    return parts.join(' ')
  }
}
