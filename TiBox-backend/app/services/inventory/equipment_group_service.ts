import Equipment from '#models/equipment'
import EquipmentGroup from '#models/equipment_group'
import MaintenanceRecord from '#models/maintenance_record'
import AuditService, { type AuditContext } from '#services/audit/audit_service'

type EquipmentGroupPayload = {
  description?: string | null
  equipmentIds?: string[]
  name?: string
}

type EquipmentGroupValidationErrors = Record<string, string[]>

export class EquipmentGroupValidationError extends Error {
  constructor(public errors: EquipmentGroupValidationErrors) {
    super('Equipment group validation failed')
  }
}

export default class EquipmentGroupService {
  private auditService = new AuditService()

  async list() {
    const groups = await EquipmentGroup.query().preload('equipment').orderBy('name', 'asc')
    const allEquipmentIds = Array.from(
      new Set(groups.flatMap((group) => group.equipment.map((item) => item.id)))
    )

    if (allEquipmentIds.length === 0) {
      return groups.map((group) => ({
        ...group.serialize(),
        progress: { completed: 0, percent: 0, total: 0 },
      }))
    }

    const records = await MaintenanceRecord.query()
      .whereIn('equipment_id', allEquipmentIds)
      .whereNot('status', 'cancelled')

    const latestByEquipment = new Map<string, MaintenanceRecord>()

    for (const record of records) {
      const current = latestByEquipment.get(record.equipmentId)

      if (!current || this.compareRecordPriority(record, current) > 0) {
        latestByEquipment.set(record.equipmentId, record)
      }
    }

    return groups.map((group) => {
      const total = group.equipment.length
      const completed = group.equipment.filter(
        (item) => latestByEquipment.get(item.id)?.status === 'completed'
      ).length
      const percent = total > 0 ? Math.round((completed / total) * 100) : 0

      return {
        ...group.serialize(),
        progress: { completed, percent, total },
      }
    })
  }

  private compareRecordPriority(candidate: MaintenanceRecord, current: MaintenanceRecord) {
    const statusDifference =
      this.recordStatusPriority(candidate.status) - this.recordStatusPriority(current.status)

    if (statusDifference !== 0) {
      return statusDifference
    }

    return this.recordDateMillis(candidate) - this.recordDateMillis(current)
  }

  private recordStatusPriority(status: string) {
    if (['pending', 'in_progress', 'scheduled', 'rescheduled', 'overdue'].includes(status)) {
      return 2
    }

    if (status === 'completed') {
      return 1
    }

    return 0
  }

  private recordDateMillis(record: MaintenanceRecord) {
    return (
      record.scheduledDate?.toMillis() ??
      record.closedAt?.toMillis() ??
      record.performedAt?.toMillis() ??
      record.receivedAt?.toMillis() ??
      0
    )
  }

  find(id: string) {
    return EquipmentGroup.query().where('id', id).preload('equipment').first()
  }

  async create(payload: EquipmentGroupPayload, audit?: AuditContext) {
    await this.validate(payload)

    const group = await EquipmentGroup.create({
      description: payload.description ?? null,
      name: payload.name!,
      createdBy: audit?.userId ?? null,
      updatedBy: audit?.userId ?? null,
    })

    if (payload.equipmentIds) {
      await group.related('equipment').sync(payload.equipmentIds)
    }

    await this.auditService.record({
      ...audit,
      action: 'equipment_group.created',
      entityType: 'equipment_group',
      entityId: group.id,
      newValues: { ...group.$attributes, equipmentIds: payload.equipmentIds ?? [] },
    })

    return this.find(group.id)
  }

  async update(id: string, payload: EquipmentGroupPayload, audit?: AuditContext) {
    const group = await EquipmentGroup.find(id)

    if (!group) {
      return null
    }

    await this.validate(payload)

    const oldValues = { ...group.$attributes }

    group.merge({
      ...(payload.description !== undefined ? { description: payload.description } : {}),
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      updatedBy: audit?.userId ?? group.updatedBy,
    })
    await group.save()

    if (payload.equipmentIds) {
      await group.related('equipment').sync(payload.equipmentIds)
    }

    await this.auditService.record({
      ...audit,
      action: 'equipment_group.updated',
      entityType: 'equipment_group',
      entityId: group.id,
      oldValues,
      newValues: { ...group.$attributes, equipmentIds: payload.equipmentIds },
    })

    return this.find(group.id)
  }

  async delete(id: string, audit?: AuditContext) {
    const group = await EquipmentGroup.find(id)

    if (!group) {
      return null
    }

    const oldValues = { ...group.$attributes }
    await group.delete()

    await this.auditService.record({
      ...audit,
      action: 'equipment_group.deleted',
      entityType: 'equipment_group',
      entityId: group.id,
      oldValues,
    })

    return group
  }

  async attachEquipment(id: string, equipmentId: string, audit?: AuditContext) {
    const group = await this.findGroup(id)
    await this.ensureEquipment(equipmentId)
    await group.related('equipment').attach([equipmentId])

    await this.auditService.record({
      ...audit,
      action: 'equipment_group.equipment_attached',
      entityType: 'equipment_group',
      entityId: group.id,
      newValues: { equipmentId },
    })

    return this.find(group.id)
  }

  async detachEquipment(id: string, equipmentId: string, audit?: AuditContext) {
    const group = await this.findGroup(id)
    await group.related('equipment').detach([equipmentId])

    await this.auditService.record({
      ...audit,
      action: 'equipment_group.equipment_detached',
      entityType: 'equipment_group',
      entityId: group.id,
      oldValues: { equipmentId },
    })

    return this.find(group.id)
  }

  private async validate(payload: EquipmentGroupPayload) {
    const errors: EquipmentGroupValidationErrors = {}

    if (payload.equipmentIds) {
      await Promise.all(
        payload.equipmentIds.map((equipmentId) => this.ensureEquipment(equipmentId, errors))
      )
    }

    if (Object.keys(errors).length > 0) {
      throw new EquipmentGroupValidationError(errors)
    }
  }

  private async findGroup(id: string) {
    const group = await EquipmentGroup.find(id)

    if (!group) {
      throw new EquipmentGroupValidationError({ id: ['Equipment group does not exist'] })
    }

    return group
  }

  private async ensureEquipment(equipmentId: string, errors?: EquipmentGroupValidationErrors) {
    const equipment = await Equipment.query()
      .where('id', equipmentId)
      .whereNull('deleted_at')
      .first()

    if (!equipment) {
      if (errors) {
        errors.equipmentIds = [...(errors.equipmentIds ?? []), `${equipmentId} does not exist`]
        return
      }

      throw new EquipmentGroupValidationError({ equipmentId: ['Equipment does not exist'] })
    }
  }
}
