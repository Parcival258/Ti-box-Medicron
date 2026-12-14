import Equipment from '#models/equipment'
import AuditLog from '#models/audit_log'
import FailureReport from '#models/failure_report'
import MaintenanceRecord from '#models/maintenance_record'
import MaintenanceSchedule from '#models/maintenance_schedule'
import User from '#models/user'
import AlertService from '#services/alerts/alert_service'
import AuditService, { type AuditContext } from '#services/audit/audit_service'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import db from '@adonisjs/lucid/services/db'
import { DateTime } from 'luxon'

type MaintenanceRecordPayload = Omit<Partial<MaintenanceRecord>, 'componentsCost' | 'cost'> & {
  componentsCost?: number | string | null
  cost?: number | string | null
  scheduleNextMaintenance?: boolean
}

type ListMaintenanceRecordFilters = {
  equipmentId?: string
  maintenanceScheduleId?: string
  maintenanceType?: string
  currentStage?: string
  equipmentGroupId?: string
  headquarterId?: string
  page?: number
  performedBy?: string
  performedFrom?: DateTime
  performedTo?: DateTime
  perPage?: number
  priority?: string
  scheduledFrom?: DateTime
  scheduledTo?: DateTime
  search?: string
  status?: string
}

type MaintenanceValidationErrors = Record<string, string[]>

export class MaintenanceRecordValidationError extends Error {
  constructor(public errors: MaintenanceValidationErrors) {
    super('Maintenance record validation failed')
  }
}

export default class MaintenanceRecordService {
  private alertService = new AlertService()
  private auditService = new AuditService()

  list(filters: ListMaintenanceRecordFilters) {
    return this.buildListQuery(filters)
      .preload('equipment', (equipmentQuery) => {
        equipmentQuery.preload('headquarter').preload('location')
      })
      .preload('maintenanceSchedule')
      .preload('performer')
      .preload('failureReports')
      .orderBy('performed_at', 'desc')
      .orderBy('scheduled_date', 'desc')
      .paginate(filters.page ?? 1, filters.perPage ?? 20)
  }

  async metrics(filters: ListMaintenanceRecordFilters) {
    const records = await this.buildListQuery(filters).select([
      'status',
      'received_at',
      'performed_at',
      'closed_at',
      'components_cost',
      'cost',
    ])

    let completed = 0
    let open = 0
    let totalComponentsCost = 0
    let totalServiceCost = 0
    let durationHoursSum = 0
    let durationCount = 0

    for (const record of records) {
      if (record.status === 'completed') {
        completed += 1
        const end = record.closedAt ?? record.performedAt

        if (record.receivedAt && end) {
          const diffHours = (end.toMillis() - record.receivedAt.toMillis()) / 3_600_000

          if (diffHours >= 0) {
            durationHoursSum += diffHours
            durationCount += 1
          }
        }
      } else if (
        ['scheduled', 'pending', 'in_progress', 'rescheduled', 'overdue'].includes(record.status)
      ) {
        open += 1
      }

      totalComponentsCost += Number(record.componentsCost ?? 0)
      totalServiceCost += Number(record.cost ?? 0)
    }

    const total = records.length

    return {
      total,
      completed,
      open,
      complianceRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      avgResolutionHours:
        durationCount > 0 ? Math.round((durationHoursSum / durationCount) * 10) / 10 : null,
      totalComponentsCost: Math.round(totalComponentsCost * 100) / 100,
      totalServiceCost: Math.round(totalServiceCost * 100) / 100,
      totalCost: Math.round((totalComponentsCost + totalServiceCost) * 100) / 100,
    }
  }

  private buildListQuery(filters: ListMaintenanceRecordFilters) {
    const query = MaintenanceRecord.query()

    if (filters.equipmentId) {
      query.where('equipment_id', filters.equipmentId)
    }

    if (filters.maintenanceScheduleId) {
      query.where('maintenance_schedule_id', filters.maintenanceScheduleId)
    }

    if (filters.performedBy) {
      query.where('performed_by', filters.performedBy)
    }

    if (filters.maintenanceType) {
      query.where('maintenance_type', filters.maintenanceType)
    }

    if (filters.status) {
      query.where('status', filters.status)
    } else {
      query.whereNot('status', 'cancelled')
    }

    if (filters.priority) {
      query.where('priority', filters.priority)
    }

    if (filters.currentStage) {
      query.where('current_stage', filters.currentStage)
    }

    if (filters.headquarterId) {
      query.whereHas('equipment', (equipmentQuery) => {
        equipmentQuery.where('headquarter_id', filters.headquarterId!)
      })
    }

    if (filters.equipmentGroupId) {
      query.whereIn('equipment_id', (builder) => {
        builder
          .from('equipment_group_items')
          .select('equipment_id')
          .where('equipment_group_id', filters.equipmentGroupId!)
      })
    }

    if (filters.performedFrom) {
      query.where('performed_at', '>=', filters.performedFrom.toSQL()!)
    }

    if (filters.performedTo) {
      query.where('performed_at', '<=', filters.performedTo.toSQL()!)
    }

    if (filters.scheduledFrom) {
      query.where('scheduled_date', '>=', filters.scheduledFrom.toSQLDate()!)
    }

    if (filters.scheduledTo) {
      query.where('scheduled_date', '<=', filters.scheduledTo.toSQLDate()!)
    }

    if (filters.search) {
      const pattern = `%${filters.search}%`

      query.where((builder) => {
        builder
          .whereILike('description', pattern)
          .orWhereILike('diagnosis', pattern)
          .orWhereILike('actions_taken', pattern)
          .orWhereHas('equipment', (equipmentQuery) => {
            equipmentQuery.where((eqBuilder) => {
              eqBuilder
                .whereILike('internal_code', pattern)
                .orWhereILike('serial', pattern)
                .orWhereILike('asset_tag', pattern)
                .orWhereILike('type', pattern)
                .orWhereILike('brand', pattern)
                .orWhereILike('model', pattern)
            })
          })
          .orWhereHas('performer', (performerQuery) => {
            performerQuery.whereILike('name', pattern)
          })
      })
    }

    return query
  }

  find(id: string) {
    return MaintenanceRecord.query()
      .where('id', id)
      .preload('equipment', (equipmentQuery) => {
        equipmentQuery.preload('headquarter').preload('location')
      })
      .preload('maintenanceSchedule')
      .preload('performer')
      .preload('failureReports')
      .first()
  }

  async create(payload: MaintenanceRecordPayload, audit?: AuditContext) {
    const recordPayload = this.stripVirtualFields(payload)
    await this.validate(recordPayload)

    const createdRecord = await db.transaction(async (trx) => {
      const record = await MaintenanceRecord.create(
        {
          ...recordPayload,
          status: recordPayload.status ?? 'pending',
          priority: recordPayload.priority ?? 'medium',
          componentsCost:
            recordPayload.componentsCost === undefined || recordPayload.componentsCost === null
              ? null
              : String(recordPayload.componentsCost),
          cost:
            recordPayload.cost === undefined || recordPayload.cost === null
              ? null
              : String(recordPayload.cost),
          createdBy: audit?.userId ?? recordPayload.createdBy,
          updatedBy: audit?.userId ?? recordPayload.updatedBy,
        },
        { client: trx }
      )

      await this.syncOperationalState(record, trx)

      await this.auditService.record({
        ...audit,
        action: 'maintenance_record.created',
        entityType: 'maintenance_record',
        entityId: record.id,
        newValues: record.$attributes,
      })

      return record
    })

    await this.resolveOverdueScheduleAlert(createdRecord, audit)
    await this.resolveLinkedFailureReports(createdRecord, audit)

    return this.find(createdRecord.id)
  }

  async update(id: string, payload: MaintenanceRecordPayload, audit?: AuditContext) {
    const record = await MaintenanceRecord.find(id)

    if (!record) {
      return null
    }

    const recordPayload = this.stripVirtualFields(payload)

    await this.validate({
      ...record.$attributes,
      ...recordPayload,
    })

    const updatedRecord = await db.transaction(async (trx) => {
      const oldValues = { ...record.$attributes }

      record.useTransaction(trx)
      record.merge({
        ...recordPayload,
        componentsCost:
          recordPayload.componentsCost === undefined || recordPayload.componentsCost === null
            ? record.componentsCost
            : String(recordPayload.componentsCost),
        cost:
          recordPayload.cost === undefined || recordPayload.cost === null
            ? record.cost
            : String(recordPayload.cost),
        updatedBy: audit?.userId ?? recordPayload.updatedBy,
      })
      await record.save()

      await this.syncOperationalState(record, trx)

      await this.auditService.record({
        ...audit,
        action: 'maintenance_record.updated',
        entityType: 'maintenance_record',
        entityId: record.id,
        oldValues,
        newValues: record.$attributes,
      })

      return record
    })

    await this.resolveOverdueScheduleAlert(updatedRecord, audit)
    await this.resolveLinkedFailureReports(updatedRecord, audit)

    return this.find(updatedRecord.id)
  }

  async close(id: string, payload: MaintenanceRecordPayload, audit?: AuditContext) {
    const existingRecord = await MaintenanceRecord.query()
      .where('id', id)
      .preload('maintenanceSchedule')
      .first()

    if (!existingRecord) {
      return null
    }

    this.assertMutable(existingRecord)

    const { scheduleNextMaintenance, ...recordPayload } = payload
    const closedAt = recordPayload.closedAt ?? recordPayload.performedAt ?? DateTime.local()
    const resolvedNextMaintenanceAt = this.resolveNextMaintenanceAt(
      existingRecord,
      recordPayload,
      closedAt
    )

    const updatedRecord = await this.update(
      id,
      {
        ...recordPayload,
        closedAt,
        componentsCost: recordPayload.componentsCost ?? recordPayload.cost,
        componentsUsed: recordPayload.componentsUsed ?? recordPayload.partsReplaced,
        currentStage: 'closure',
        nextMaintenanceAt: resolvedNextMaintenanceAt,
        performedAt: recordPayload.performedAt ?? closedAt,
        status: 'completed',
      },
      audit
    )

    if (
      updatedRecord &&
      scheduleNextMaintenance &&
      resolvedNextMaintenanceAt &&
      updatedRecord.finalDestination !== 'retirado'
    ) {
      await this.scheduleNextOccurrence(updatedRecord, resolvedNextMaintenanceAt, audit)
    }

    return updatedRecord
  }

  updateReception(id: string, payload: MaintenanceRecordPayload, audit?: AuditContext) {
    return this.updateStage(
      id,
      'reception',
      {
        ...payload,
        receivedAt: payload.receivedAt ?? DateTime.local(),
      },
      audit
    )
  }

  updateExecution(id: string, payload: MaintenanceRecordPayload, audit?: AuditContext) {
    return this.updateStage(id, 'execution', payload, audit)
  }

  async updateClosure(id: string, payload: MaintenanceRecordPayload, audit?: AuditContext) {
    const existingRecord = await MaintenanceRecord.query()
      .where('id', id)
      .preload('maintenanceSchedule')
      .first()

    if (!existingRecord) {
      return null
    }

    this.assertMutable(existingRecord)

    const { scheduleNextMaintenance, ...recordPayload } = payload
    const closedAt = recordPayload.closedAt ?? recordPayload.performedAt ?? DateTime.local()
    const resolvedNextMaintenanceAt = this.resolveNextMaintenanceAt(
      existingRecord,
      recordPayload,
      closedAt
    )

    const updatedRecord = await this.updateStage(
      id,
      'closure',
      {
        ...recordPayload,
        closedAt,
        nextMaintenanceAt: resolvedNextMaintenanceAt,
        performedAt: recordPayload.performedAt ?? closedAt,
        status: 'completed',
      },
      audit
    )

    if (
      updatedRecord &&
      scheduleNextMaintenance &&
      resolvedNextMaintenanceAt &&
      updatedRecord.finalDestination !== 'retirado'
    ) {
      await this.scheduleNextOccurrence(updatedRecord, resolvedNextMaintenanceAt, audit)
    }

    return updatedRecord
  }

  async history(id: string) {
    const record = await this.ensureRecordExists(id)

    return AuditLog.query()
      .where((builder) => {
        builder.where((recordLogs) => {
          recordLogs.where('entity_type', 'maintenance_record').where('entity_id', record.id)
        })

        if (record.maintenanceScheduleId) {
          builder.orWhere((scheduleLogs) => {
            scheduleLogs
              .where('entity_type', 'maintenance_schedule')
              .where('entity_id', record.maintenanceScheduleId!)
          })
        }

        builder.orWhere((attachmentLogs) => {
          attachmentLogs
            .where('entity_type', 'attachment')
            .whereIn('action', [
              'maintenance_record_attachment.uploaded',
              'maintenance_record_attachment.deleted',
            ])
            .whereRaw("(new_values->>'entityId' = ? or old_values->>'entityId' = ?)", [
              record.id,
              record.id,
            ])
        })
      })
      .preload('user')
      .orderBy('created_at', 'desc')
  }

  private async updateStage(
    id: string,
    stage: NonNullable<MaintenanceRecord['currentStage']>,
    payload: MaintenanceRecordPayload,
    audit?: AuditContext
  ) {
    const record = await MaintenanceRecord.find(id)

    if (!record) {
      return null
    }

    this.assertMutable(record)

    const recordPayload = this.stripVirtualFields(payload)

    await this.validate({
      ...record.$attributes,
      ...recordPayload,
    })

    const updatedRecord = await db.transaction(async (trx) => {
      const oldValues = { ...record.$attributes }

      record.useTransaction(trx)
      record.merge({
        ...recordPayload,
        currentStage: stage,
        status: stage === 'closure' ? 'completed' : 'in_progress',
        componentsCost:
          recordPayload.componentsCost === undefined || recordPayload.componentsCost === null
            ? record.componentsCost
            : String(recordPayload.componentsCost),
        cost:
          recordPayload.cost === undefined || recordPayload.cost === null
            ? record.cost
            : String(recordPayload.cost),
        updatedBy: audit?.userId ?? recordPayload.updatedBy,
      })
      await record.save()

      await this.syncOperationalState(record, trx)

      await this.auditService.record({
        ...audit,
        action: `maintenance_record.${stage}_updated`,
        entityType: 'maintenance_record',
        entityId: record.id,
        oldValues,
        newValues: record.$attributes,
      })

      return record
    })

    await this.resolveOverdueScheduleAlert(updatedRecord, audit)
    await this.resolveLinkedFailureReports(updatedRecord, audit)

    return this.find(updatedRecord.id)
  }

  private async syncOperationalState(record: MaintenanceRecord, trx: TransactionClientContract) {
    const equipment = await Equipment.query({ client: trx })
      .where('id', record.equipmentId)
      .whereNull('deleted_at')
      .first()

    if (!equipment) {
      return
    }

    equipment.useTransaction(trx)

    if (record.status === 'completed') {
      equipment.lastMaintenanceAt = record.performedAt ?? record.closedAt ?? DateTime.local()

      if (record.finalDestination === 'retirado') {
        equipment.status = 'retired'
        equipment.nextMaintenanceAt = null
      } else {
        if (equipment.status !== 'retired') {
          equipment.status = 'active'
        }
        equipment.nextMaintenanceAt = record.nextMaintenanceAt
      }
    } else if (record.status === 'in_progress' && equipment.status !== 'retired') {
      equipment.status = 'in_maintenance'
    }

    await equipment.save()

    if (record.maintenanceScheduleId) {
      const schedule = await MaintenanceSchedule.query({ client: trx })
        .where('id', record.maintenanceScheduleId)
        .first()

      if (schedule) {
        schedule.useTransaction(trx)
        schedule.status = record.status
        schedule.updatedBy = record.updatedBy
        await schedule.save()
      }
    }
  }

  private async resolveOverdueScheduleAlert(record: MaintenanceRecord, audit?: AuditContext) {
    if (
      record.maintenanceScheduleId &&
      (record.status === 'completed' || record.status === 'cancelled')
    ) {
      await this.alertService.resolveByKey(
        `maintenance_schedule_overdue:${record.maintenanceScheduleId}`,
        audit
      )
    }
  }

  private async resolveLinkedFailureReports(record: MaintenanceRecord, audit?: AuditContext) {
    if (record.status !== 'completed') {
      return
    }

    const reports = await FailureReport.query()
      .where('maintenance_record_id', record.id)
      .whereIn('status', ['open', 'in_review'])

    for (const report of reports) {
      const oldValues = { ...report.$attributes }
      report.status = 'resolved'
      report.closedAt = record.closedAt ?? DateTime.local()
      await report.save()

      await this.auditService.record({
        ...audit,
        action: 'failure_report.updated',
        entityType: 'failure_report',
        entityId: report.id,
        oldValues,
        newValues: report.$attributes,
      })

      await this.alertService.resolveByKey(`damaged_equipment_reported:${report.id}`, audit)
    }
  }

  private async validate(payload: MaintenanceRecordPayload) {
    const errors: MaintenanceValidationErrors = {}

    await Promise.all([
      this.ensureEquipment(errors, payload.equipmentId),
      this.ensureSchedule(errors, payload.equipmentId, payload.maintenanceScheduleId),
      this.ensureUser(errors, 'performedBy', payload.performedBy),
    ])

    this.ensureChronologicalDates(errors, payload)

    if (Object.keys(errors).length > 0) {
      throw new MaintenanceRecordValidationError(errors)
    }
  }

  private ensureChronologicalDates(
    errors: MaintenanceValidationErrors,
    payload: MaintenanceRecordPayload
  ) {
    const receivedDate = payload.receivedAt?.toISODate()
    const closedDate = payload.closedAt?.toISODate()
    const nextDate = payload.nextMaintenanceAt?.toISODate()

    if (receivedDate && closedDate && closedDate < receivedDate) {
      this.addError(
        errors,
        'closedAt',
        'La fecha de cierre no puede ser anterior a la fecha de recepcion'
      )
    }

    if (closedDate && nextDate && nextDate < closedDate) {
      this.addError(
        errors,
        'nextMaintenanceAt',
        'La fecha del proximo mantenimiento no puede ser anterior a la fecha de cierre'
      )
    }
  }

  private assertMutable(record: MaintenanceRecord) {
    if (record.status === 'completed' || record.status === 'cancelled') {
      throw new MaintenanceRecordValidationError({
        status: ['No es posible modificar un mantenimiento cerrado o cancelado'],
      })
    }
  }

  private stripVirtualFields(payload: MaintenanceRecordPayload) {
    const sanitized = { ...payload }
    delete sanitized.scheduleNextMaintenance
    return sanitized
  }

  private resolveNextMaintenanceAt(
    record: MaintenanceRecord,
    payload: MaintenanceRecordPayload,
    closedAt: DateTime
  ) {
    if (payload.finalDestination === 'retirado') {
      return null
    }

    if (payload.nextMaintenanceAt !== undefined) {
      return payload.nextMaintenanceAt
    }

    if (record.nextMaintenanceAt) {
      return record.nextMaintenanceAt
    }

    const frequencyMonths = record.maintenanceSchedule?.frequencyMonths

    return frequencyMonths ? closedAt.plus({ months: frequencyMonths }) : null
  }

  private async scheduleNextOccurrence(
    record: MaintenanceRecord,
    nextDate: DateTime,
    audit?: AuditContext
  ) {
    const equipment = await Equipment.query()
      .where('id', record.equipmentId)
      .whereNull('deleted_at')
      .first()

    if (!equipment || equipment.status === 'retired') {
      return null
    }

    const scheduledForSql = nextDate.toSQLDate()!
    const existing = await MaintenanceSchedule.query()
      .where('equipment_id', record.equipmentId)
      .where('scheduled_for', scheduledForSql)
      .whereIn('status', ['scheduled', 'pending', 'in_progress', 'rescheduled', 'overdue'])
      .first()

    if (existing) {
      return existing
    }

    const previousSchedule = record.maintenanceSchedule
    const assignedTechnicianId = previousSchedule?.assignedTechnicianId ?? record.performedBy
    const frequencyMonths = previousSchedule?.frequencyMonths ?? null
    const notes = previousSchedule?.notes ?? null

    return db.transaction(async (trx) => {
      const nextSchedule = await MaintenanceSchedule.create(
        {
          assignedTechnicianId,
          createdBy: audit?.userId ?? record.updatedBy,
          equipmentId: record.equipmentId,
          frequencyMonths,
          maintenanceType: record.maintenanceType,
          notes,
          priority: record.priority,
          scheduledFor: nextDate,
          status: 'scheduled',
          updatedBy: audit?.userId ?? record.updatedBy,
        },
        { client: trx }
      )

      const nextRecord = await MaintenanceRecord.create(
        {
          createdBy: audit?.userId ?? record.updatedBy,
          description: notes,
          equipmentId: record.equipmentId,
          maintenanceScheduleId: nextSchedule.id,
          maintenanceType: nextSchedule.maintenanceType,
          performedBy: assignedTechnicianId,
          priority: nextSchedule.priority,
          scheduledDate: nextDate,
          status: 'scheduled',
          updatedBy: audit?.userId ?? record.updatedBy,
        },
        { client: trx }
      )

      await this.auditService.record({
        ...audit,
        action: 'maintenance_schedule.created',
        entityType: 'maintenance_schedule',
        entityId: nextSchedule.id,
        newValues: nextSchedule.$attributes,
      })

      await this.auditService.record({
        ...audit,
        action: 'maintenance_record.created',
        entityType: 'maintenance_record',
        entityId: nextRecord.id,
        newValues: nextRecord.$attributes,
      })

      return nextSchedule
    })
  }

  private async ensureEquipment(errors: MaintenanceValidationErrors, equipmentId?: string | null) {
    if (!equipmentId) {
      this.addError(errors, 'equipmentId', 'Equipment is required')
      return
    }

    const equipment = await Equipment.query()
      .where('id', equipmentId)
      .whereNull('deleted_at')
      .first()

    if (!equipment) {
      this.addError(errors, 'equipmentId', 'Equipment does not exist')
    }
  }

  private async ensureSchedule(
    errors: MaintenanceValidationErrors,
    equipmentId?: string | null,
    scheduleId?: string | null
  ) {
    if (!scheduleId) {
      return
    }

    const schedule = await MaintenanceSchedule.query().where('id', scheduleId).first()

    if (!schedule) {
      this.addError(errors, 'maintenanceScheduleId', 'Maintenance schedule does not exist')
      return
    }

    if (equipmentId && schedule.equipmentId !== equipmentId) {
      this.addError(
        errors,
        'maintenanceScheduleId',
        'Maintenance schedule does not belong to the selected equipment'
      )
    }
  }

  private async ensureUser(
    errors: MaintenanceValidationErrors,
    field: string,
    userId?: string | null
  ) {
    if (!userId) {
      return
    }

    const user = await User.query().where('id', userId).where('is_active', true).first()

    if (!user) {
      this.addError(errors, field, `${field} does not exist or is inactive`)
    }
  }

  private addError(errors: MaintenanceValidationErrors, field: string, message: string) {
    errors[field] = [...(errors[field] ?? []), message]
  }

  private async ensureRecordExists(id: string) {
    const record = await MaintenanceRecord.query().where('id', id).first()

    if (!record) {
      throw new MaintenanceRecordValidationError({ id: ['Maintenance record does not exist'] })
    }

    return record
  }
}
