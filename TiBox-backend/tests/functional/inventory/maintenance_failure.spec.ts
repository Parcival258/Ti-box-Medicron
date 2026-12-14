import AuditLog from '#models/audit_log'
import Alert from '#models/alert'
import Attachment from '#models/attachment'
import Equipment from '#models/equipment'
import EquipmentGroup from '#models/equipment_group'
import FailureReport from '#models/failure_report'
import Headquarter from '#models/headquarter'
import Location from '#models/location'
import MaintenanceRecord from '#models/maintenance_record'
import MaintenanceSchedule from '#models/maintenance_schedule'
import Permission from '#models/permission'
import Role from '#models/role'
import User from '#models/user'
import AlertService from '#services/alerts/alert_service'
import DashboardService from '#services/reports/dashboard_service'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'
import { rm, writeFile } from 'node:fs/promises'
import { isAbsolute } from 'node:path'

type MaintenanceScheduleResponse = {
  id: string
  equipmentId: string
  status: string
  statusLabel: string
}

type MaintenanceRecordResponse = {
  id: string
  status: string
}

type FailureReportResponse = {
  closedAt: string | null
  id: string
  status: string
}

type AttachmentResponse = {
  fileName: string
  id: string
  uploadedBy: string | null
}

const uniqueSuffix = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

async function createActor(permissionSlugs: string[]) {
  const suffix = uniqueSuffix()
  const role = await Role.create({
    name: `Maintenance actor ${suffix}`,
    slug: `maintenance-actor-${suffix}`,
    isActive: true,
  })
  const permissions = await Promise.all(
    permissionSlugs.map((slug) =>
      Permission.updateOrCreate(
        { slug },
        {
          name: slug,
          slug,
          description: null,
        }
      )
    )
  )

  await role.related('permissions').sync(permissions.map((permission) => permission.id))

  return User.create({
    name: `Actor ${suffix}`,
    email: `actor-${suffix}@example.com`,
    password: 'password123',
    roleId: role.id,
    isActive: true,
  })
}

async function createEquipmentContext() {
  const suffix = uniqueSuffix()
  const headquarter = await Headquarter.create({
    name: `HQ maintenance ${suffix}`,
    isActive: true,
  })
  const location = await Location.create({
    headquarterId: headquarter.id,
    area: `Lab ${suffix}`,
    isActive: true,
  })
  const technician = await User.create({
    name: `Technician ${suffix}`,
    email: `technician-${suffix}@example.com`,
    password: 'password123',
    isActive: true,
  })
  const equipment = await Equipment.create({
    internalCode: `EQ-MAINT-${suffix}`,
    serial: `SN-MAINT-${suffix}`,
    type: 'Laptop',
    brand: 'Lenovo',
    model: 'ThinkPad',
    ownershipType: 'owned',
    status: 'active',
    headquarterId: headquarter.id,
    locationId: location.id,
  })

  return { equipment, technician }
}

test.group('Maintenance and failure modules', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('manages maintenance schedule catalogs and status flow', async ({ assert, client }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const catalogsResponse = await client
      .get('/api/v1/maintenance/schedules/catalogs')
      .loginAs(actor)

    catalogsResponse.assertOk()
    assert.deepInclude(catalogsResponse.body().statuses, {
      label: 'Programado',
      value: 'scheduled',
    })
    assert.deepInclude(catalogsResponse.body().statuses, {
      label: 'Reprogramado',
      value: 'rescheduled',
    })

    const createResponse = await client.post('/api/v1/maintenance/schedules').loginAs(actor).json({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      priority: 'high',
      scheduledFor: '2026-08-15',
      assignedTechnicianId: technician.id,
      frequencyMonths: 6,
      notes: 'Revision semestral.',
    })

    createResponse.assertCreated()
    createResponse.assertBodyContains({
      equipmentId: equipment.id,
      status: 'scheduled',
      statusLabel: 'Programado',
    })

    const scheduleId = (createResponse.body() as unknown as MaintenanceScheduleResponse).id
    const pendingResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/pending`)
      .loginAs(actor)

    pendingResponse.assertOk()
    pendingResponse.assertBodyContains({ status: 'pending', statusLabel: 'Pendiente' })

    const startResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/start`)
      .loginAs(actor)

    startResponse.assertOk()
    startResponse.assertBodyContains({ status: 'in_progress', statusLabel: 'En proceso' })

    const rescheduleResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/reschedule`)
      .loginAs(actor)
      .json({
        scheduledFor: '2026-09-01',
        assignedTechnicianId: technician.id,
        notes: 'Cambio por disponibilidad del tecnico.',
      })

    rescheduleResponse.assertOk()
    rescheduleResponse.assertBodyContains({
      status: 'rescheduled',
      statusLabel: 'Reprogramado',
    })

    const finishResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/finish`)
      .loginAs(actor)

    finishResponse.assertOk()
    finishResponse.assertBodyContains({ status: 'completed', statusLabel: 'Finalizado' })

    const listResponse = await client
      .get('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .qs({ equipmentId: equipment.id })

    listResponse.assertOk()
    assert.equal((listResponse.body() as unknown as { meta: { total: number } }).meta.total, 1)
    assert.isNotNull(await AuditLog.findBy('entity_id', scheduleId))

    const cancelTarget = await MaintenanceSchedule.create({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      status: 'scheduled',
      priority: 'medium',
      scheduledFor: DateTime.fromISO('2026-10-15'),
    })
    const cancelResponse = await client
      .patch(`/api/v1/maintenance/schedules/${cancelTarget.id}/cancel`)
      .loginAs(actor)

    cancelResponse.assertOk()
    cancelResponse.assertBodyContains({ status: 'cancelled', statusLabel: 'Cancelado' })
  })

  test('creates and closes maintenance records updating equipment and schedule', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])
    const schedule = await MaintenanceSchedule.create({
      equipmentId: equipment.id,
      maintenanceType: 'corrective',
      status: 'scheduled',
      priority: 'medium',
      scheduledFor: DateTime.fromISO('2026-08-20'),
      assignedTechnicianId: technician.id,
    })

    const createResponse = await client.post('/api/v1/maintenance/records').loginAs(actor).json({
      equipmentId: equipment.id,
      maintenanceScheduleId: schedule.id,
      maintenanceType: 'corrective',
      status: 'in_progress',
      priority: 'medium',
      scheduledDate: '2026-08-20',
      performedBy: technician.id,
      description: 'Diagnostico inicial.',
    })

    createResponse.assertCreated()
    createResponse.assertBodyContains({ status: 'in_progress' })

    const recordId = (createResponse.body() as unknown as MaintenanceRecordResponse).id
    const closeResponse = await client
      .patch(`/api/v1/maintenance/records/${recordId}/close`)
      .loginAs(actor)
      .json({
        performedBy: technician.id,
        diagnosis: 'Memoria defectuosa.',
        actionsTaken: 'Cambio de modulo RAM.',
        cost: 120000,
        nextMaintenanceAt: '2026-12-20',
      })

    closeResponse.assertOk()
    closeResponse.assertBodyContains({ status: 'completed' })

    await equipment.refresh()
    await schedule.refresh()
    const record = await MaintenanceRecord.findOrFail(recordId)

    assert.equal(equipment.status, 'active')
    assert.exists(equipment.lastMaintenanceAt)
    assert.equal(schedule.status, 'completed')
    assert.equal(record.cost, '120000.00')
  })

  test('creates and closes failure reports', async ({ assert, client }) => {
    const { equipment } = await createEquipmentContext()
    const actor = await createActor([
      'failure_reports.view',
      'failure_reports.create',
      'failure_reports.manage',
    ])

    const createResponse = await client.post('/api/v1/failure-reports').loginAs(actor).json({
      equipmentId: equipment.id,
      title: 'Pantalla sin imagen',
      description: 'El equipo enciende pero no presenta video.',
      priority: 'critical',
    })

    createResponse.assertCreated()
    createResponse.assertBodyContains({
      status: 'open',
      reportedBy: actor.id,
    })

    const reportId = (createResponse.body() as unknown as FailureReportResponse).id
    const closeResponse = await client
      .patch(`/api/v1/failure-reports/${reportId}/close`)
      .loginAs(actor)
      .json({ status: 'resolved' })

    closeResponse.assertOk()
    closeResponse.assertBodyContains({ status: 'resolved' })

    const report = await FailureReport.findOrFail(reportId)

    assert.exists(report.closedAt)

    const alert = await Alert.query()
      .where('alert_key', `damaged_equipment_reported:${reportId}`)
      .firstOrFail()

    assert.equal(alert.status, 'resolved')
  })

  test('creates an alert when a failure is reported', async ({ assert, client }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'failure_reports.view',
      'failure_reports.create',
      'failure_reports.manage',
    ])

    equipment.currentResponsibleId = technician.id
    await equipment.save()

    const createResponse = await client.post('/api/v1/failure-reports').loginAs(actor).json({
      equipmentId: equipment.id,
      title: 'Teclado no responde',
      description: 'Varias teclas no funcionan.',
      priority: 'high',
    })

    createResponse.assertCreated()
    const reportId = (createResponse.body() as unknown as FailureReportResponse).id
    const alert = await Alert.query()
      .where('alert_key', `damaged_equipment_reported:${reportId}`)
      .firstOrFail()

    assert.equal(alert.type, 'damaged_equipment_reported')
    assert.equal(alert.status, 'open')
    assert.equal(alert.severity, 'high')
    assert.equal(alert.equipmentId, equipment.id)
    assert.equal(alert.entityId, reportId)
    assert.isNull(alert.assignedTo)
  })

  test('manages maintenance record attachments', async ({ assert, client }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor(['maintenance.view', 'maintenance.update'])
    const record = await MaintenanceRecord.create({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      status: 'completed',
      priority: 'medium',
      performedAt: DateTime.local(),
      performedBy: technician.id,
      description: 'Revision con evidencia adjunta.',
    })
    const fixturePath = app.tmpPath(`maintenance-evidence-${uniqueSuffix()}.pdf`)

    await writeFile(fixturePath, Buffer.from('%PDF-1.4 evidence'))

    const uploadResponse = await client
      .post(`/api/v1/maintenance/records/${record.id}/attachments`)
      .loginAs(actor)
      .field('stage', 'execution')
      .file('file', fixturePath)

    await rm(fixturePath, { force: true })

    uploadResponse.assertCreated()
    uploadResponse.assertBodyContains({
      maintenanceStage: 'execution',
      uploadedBy: actor.id,
    })

    const attachmentId = (uploadResponse.body() as unknown as AttachmentResponse).id
    const storedAttachment = await Attachment.findOrFail(attachmentId)
    assert.isFalse(isAbsolute(storedAttachment.filePath))
    assert.match(storedAttachment.filePath, /^maintenance-records\//)
    const listResponse = await client
      .get(`/api/v1/maintenance/records/${record.id}/attachments`)
      .loginAs(actor)

    listResponse.assertOk()
    assert.isTrue(
      (listResponse.body() as unknown as AttachmentResponse[]).some(
        (attachment) => attachment.id === attachmentId
      )
    )

    const downloadResponse = await client
      .get(`/api/v1/maintenance/records/${record.id}/attachments/${attachmentId}`)
      .loginAs(actor)

    downloadResponse.assertOk()

    const deleteResponse = await client
      .delete(`/api/v1/maintenance/records/${record.id}/attachments/${attachmentId}`)
      .loginAs(actor)

    deleteResponse.assertNoContent()
  })

  test('lists programmable equipment options excluding retired and deleted items', async ({
    assert,
    client,
  }) => {
    const { equipment } = await createEquipmentContext()
    const retiredEquipment = await Equipment.create({
      internalCode: `EQ-RET-${uniqueSuffix()}`,
      serial: `SN-RET-${uniqueSuffix()}`,
      type: 'Laptop',
      ownershipType: 'owned',
      status: 'retired',
    })
    const deletedEquipment = await Equipment.create({
      internalCode: `EQ-DEL-${uniqueSuffix()}`,
      serial: `SN-DEL-${uniqueSuffix()}`,
      type: 'Laptop',
      ownershipType: 'owned',
      status: 'active',
      deletedAt: DateTime.local(),
    })
    const actor = await createActor(['maintenance.view'])

    const response = await client
      .get('/api/v1/maintenance/schedules/equipment-options')
      .loginAs(actor)

    response.assertOk()
    const ids = (response.body() as Array<{ id: string }>).map((item) => item.id)

    assert.include(ids, equipment.id)
    assert.notInclude(ids, retiredEquipment.id)
    assert.notInclude(ids, deletedEquipment.id)
  })

  test('start puts equipment in_maintenance and sets receivedAt even with existing record', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
    ])

    const createResponse = await client.post('/api/v1/maintenance/schedules').loginAs(actor).json({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      priority: 'high',
      scheduledFor: '2026-08-15',
      assignedTechnicianId: technician.id,
      notes: 'Revision preventiva programada.',
    })

    createResponse.assertCreated()
    const scheduleId = (createResponse.body() as unknown as MaintenanceScheduleResponse).id

    const startResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/start`)
      .loginAs(actor)

    startResponse.assertOk()

    await equipment.refresh()
    const record = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', scheduleId)
      .firstOrFail()

    assert.equal(equipment.status, 'in_maintenance')
    assert.equal(record.status, 'in_progress')
    assert.equal(record.currentStage, 'reception')
    assert.exists(record.receivedAt)
  })

  test('updating a schedule syncs scheduledDate, priority and performer to maintenance record', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
    ])

    const createResponse = await client.post('/api/v1/maintenance/schedules').loginAs(actor).json({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      priority: 'low',
      scheduledFor: '2026-08-15',
      notes: 'Nota inicial.',
    })

    createResponse.assertCreated()
    const scheduleId = (createResponse.body() as unknown as MaintenanceScheduleResponse).id

    const updateResponse = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}`)
      .loginAs(actor)
      .json({
        assignedTechnicianId: technician.id,
        notes: 'Nota actualizada.',
        priority: 'critical',
        scheduledFor: '2026-09-10',
      })

    updateResponse.assertOk()

    const record = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', scheduleId)
      .firstOrFail()

    assert.equal(record.priority, 'critical')
    assert.equal(record.performedBy, technician.id)
    assert.equal(record.scheduledDate?.toISODate(), '2026-09-10')
    assert.equal(record.description, 'Nota actualizada.')
  })

  test('close endpoint persists quick finish fields and closure with retirado keeps equipment retired', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const scheduleResponse = await client
      .post('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .json({
        equipmentId: equipment.id,
        maintenanceType: 'corrective',
        priority: 'high',
        scheduledFor: '2026-08-20',
        assignedTechnicianId: technician.id,
      })

    scheduleResponse.assertCreated()
    const scheduleId = (scheduleResponse.body() as unknown as MaintenanceScheduleResponse).id
    const record = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', scheduleId)
      .firstOrFail()

    const closeResponse = await client
      .patch(`/api/v1/maintenance/records/${record.id}/close`)
      .loginAs(actor)
      .json({
        description: 'Ingreso por falla de fuente.',
        diagnosis: 'Fuente quemada.',
        actionsTaken: 'Reemplazo de fuente de poder.',
        partsReplaced: 'Fuente 500W',
        cost: 185000,
        performedBy: technician.id,
        nextMaintenanceAt: '2027-02-20',
      })

    closeResponse.assertOk()
    await record.refresh()
    await equipment.refresh()

    assert.equal(record.status, 'completed')
    assert.equal(record.currentStage, 'closure')
    assert.equal(record.description, 'Ingreso por falla de fuente.')
    assert.equal(record.diagnosis, 'Fuente quemada.')
    assert.equal(record.actionsTaken, 'Reemplazo de fuente de poder.')
    assert.equal(record.partsReplaced, 'Fuente 500W')
    assert.equal(record.componentsUsed, 'Fuente 500W')
    assert.equal(record.cost, '185000.00')
    assert.equal(record.componentsCost, '185000.00')
    assert.equal(equipment.status, 'active')

    const secondRecord = await MaintenanceRecord.create({
      equipmentId: equipment.id,
      maintenanceType: 'corrective',
      status: 'in_progress',
      priority: 'high',
      currentStage: 'execution',
    })

    const retireClosure = await client
      .patch(`/api/v1/maintenance/records/${secondRecord.id}/closure`)
      .loginAs(actor)
      .json({
        finalDestination: 'retirado',
        finalEquipmentState: 'Equipo dado de baja por dano irreparable.',
        receivedByName: 'Bodega TI',
      })

    retireClosure.assertOk()
    await equipment.refresh()

    assert.equal(equipment.status, 'retired')
    assert.isNull(equipment.nextMaintenanceAt)
  })

  test('marks overdue maintenance schedules in alert checks and counts rescheduled in dashboard', async ({
    assert,
  }) => {
    const { equipment, technician } = await createEquipmentContext()

    const overdueSchedule = await MaintenanceSchedule.create({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      status: 'rescheduled',
      priority: 'high',
      scheduledFor: DateTime.local().minus({ days: 3 }),
      assignedTechnicianId: technician.id,
    })
    const overdueRecord = await MaintenanceRecord.create({
      equipmentId: equipment.id,
      maintenanceScheduleId: overdueSchedule.id,
      maintenanceType: 'preventive',
      status: 'rescheduled',
      priority: 'high',
      scheduledDate: overdueSchedule.scheduledFor,
    })
    const upcomingSchedule = await MaintenanceSchedule.create({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      status: 'rescheduled',
      priority: 'medium',
      scheduledFor: DateTime.local().plus({ days: 5 }),
      assignedTechnicianId: technician.id,
    })

    const dashboardBefore = await new DashboardService().summary()
    assert.isAtLeast(dashboardBefore.maintenance.upcoming, 1)
    assert.isAtLeast(dashboardBefore.maintenance.overdue, 1)

    const result = await new AlertService().runAutomaticChecks(DateTime.local())

    assert.isTrue(
      result.alerts.some(
        (alert) =>
          alert.type === 'maintenance_schedule_overdue' && alert.entityId === overdueSchedule.id
      )
    )

    await overdueSchedule.refresh()
    await overdueRecord.refresh()
    await upcomingSchedule.refresh()

    assert.equal(overdueSchedule.status, 'overdue')
    assert.equal(overdueRecord.status, 'overdue')
    assert.equal(upcomingSchedule.status, 'rescheduled')
  })

  test('supports schedule/record search, openOnly filter, and schedule summary endpoint', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor(['maintenance.view', 'maintenance.create', 'maintenance.close'])

    const openResponse = await client
      .post('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .json({
        equipmentId: equipment.id,
        maintenanceType: 'preventive',
        priority: 'high',
        scheduledFor: DateTime.local().plus({ days: 1 }).toISODate(),
        assignedTechnicianId: technician.id,
        notes: 'Limpieza preventiva anual unica',
      })
    openResponse.assertCreated()

    const closedSchedule = await MaintenanceSchedule.create({
      equipmentId: equipment.id,
      maintenanceType: 'corrective',
      status: 'completed',
      priority: 'low',
      scheduledFor: DateTime.local().minus({ days: 10 }),
      notes: 'Cierre historico',
    })

    const searchSchedules = await client
      .get('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .qs({ openOnly: true, search: 'Limpieza preventiva anual unica' })

    searchSchedules.assertOk()
    const scheduleIds = (
      searchSchedules.body() as unknown as { data: Array<{ id: string }> }
    ).data.map((item) => item.id)
    assert.include(scheduleIds, (openResponse.body() as { id: string }).id)
    assert.notInclude(scheduleIds, closedSchedule.id)

    const searchRecords = await client
      .get('/api/v1/maintenance/records')
      .loginAs(actor)
      .qs({ search: equipment.internalCode })

    searchRecords.assertOk()
    assert.isAtLeast((searchRecords.body() as unknown as { data: unknown[] }).data.length, 1)

    const summaryResponse = await client.get('/api/v1/maintenance/schedules/summary').loginAs(actor)

    summaryResponse.assertOk()
    const summary = summaryResponse.body() as {
      open: number
      tomorrow: number
      scheduled: number
      inProgress: number
      overdue: number
    }
    assert.isAtLeast(summary.open, 1)
    assert.isAtLeast(summary.tomorrow, 1)
    assert.isAtLeast(summary.scheduled, 1)
  })

  test('enforces immutability on completed/cancelled processes and chronological date rules', async ({
    assert,
    client,
  }) => {
    const { equipment } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const scheduleResponse = await client
      .post('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .json({
        equipmentId: equipment.id,
        maintenanceType: 'preventive',
        priority: 'medium',
        scheduledFor: '2026-08-15',
      })
    scheduleResponse.assertCreated()
    const scheduleId = (scheduleResponse.body() as { id: string }).id
    const record = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', scheduleId)
      .firstOrFail()

    const invalidDates = await client
      .patch(`/api/v1/maintenance/records/${record.id}/closure`)
      .loginAs(actor)
      .json({
        closedAt: '2026-08-10',
        nextMaintenanceAt: '2026-08-05',
      })
    invalidDates.assertUnprocessableEntity()

    const validReception = await client
      .patch(`/api/v1/maintenance/records/${record.id}/reception`)
      .loginAs(actor)
      .json({ receivedAt: '2026-08-15', initialEquipmentState: 'Operativo' })
    validReception.assertOk()

    const earlierClosure = await client
      .patch(`/api/v1/maintenance/records/${record.id}/closure`)
      .loginAs(actor)
      .json({ closedAt: '2026-08-14' })
    earlierClosure.assertUnprocessableEntity()

    const validClosure = await client
      .patch(`/api/v1/maintenance/records/${record.id}/closure`)
      .loginAs(actor)
      .json({
        closedAt: '2026-08-16',
        finalDestination: 'entregado',
        finalEquipmentState: 'Optimo',
      })
    validClosure.assertOk()

    const mutateClosedSchedule = await client
      .patch(`/api/v1/maintenance/schedules/${scheduleId}/start`)
      .loginAs(actor)
    mutateClosedSchedule.assertUnprocessableEntity()

    const mutateClosedRecord = await client
      .patch(`/api/v1/maintenance/records/${record.id}/execution`)
      .loginAs(actor)
      .json({ actionsTaken: 'Edicion tardia' })
    mutateClosedRecord.assertUnprocessableEntity()
    const closedRecord = await MaintenanceRecord.findOrFail(record.id)
    assert.equal(closedRecord.actionsTaken, null)
  })

  test('schedules next occurrence automatically based on frequencyMonths and excludes retired equipment', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const scheduleResponse = await client
      .post('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .json({
        equipmentId: equipment.id,
        maintenanceType: 'preventive',
        priority: 'medium',
        scheduledFor: '2026-08-10',
        assignedTechnicianId: technician.id,
        frequencyMonths: 6,
        notes: 'Preventivo semestral',
      })
    scheduleResponse.assertCreated()
    const firstScheduleId = (scheduleResponse.body() as { id: string }).id
    const firstRecord = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', firstScheduleId)
      .firstOrFail()

    const closeResponse = await client
      .patch(`/api/v1/maintenance/records/${firstRecord.id}/closure`)
      .loginAs(actor)
      .json({
        closedAt: '2026-08-10',
        finalDestination: 'entregado',
        finalEquipmentState: 'Operativo',
        scheduleNextMaintenance: true,
      })
    closeResponse.assertOk()

    const nextSchedules = await MaintenanceSchedule.query()
      .where('equipment_id', equipment.id)
      .whereNot('id', firstScheduleId)

    assert.equal(nextSchedules.length, 1)
    assert.equal(nextSchedules[0].scheduledFor.toISODate(), '2027-02-10')
    assert.equal(nextSchedules[0].frequencyMonths, 6)
    assert.equal(nextSchedules[0].assignedTechnicianId, technician.id)

    const nextRecord = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', nextSchedules[0].id)
      .first()
    assert.isNotNull(nextRecord)

    const retiredClosure = await client
      .patch(`/api/v1/maintenance/records/${nextRecord!.id}/closure`)
      .loginAs(actor)
      .json({
        closedAt: '2027-02-10',
        finalDestination: 'retirado',
        scheduleNextMaintenance: true,
      })
    retiredClosure.assertOk()

    const schedulesAfterRetire = await MaintenanceSchedule.query().where(
      'equipment_id',
      equipment.id
    )
    assert.equal(schedulesAfterRetire.length, 2)
  })

  test('includes schedule, record and attachment events in history and computes group progress', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'equipment.view',
      'equipment.update',
    ])

    const scheduleResponse = await client
      .post('/api/v1/maintenance/schedules')
      .loginAs(actor)
      .json({
        equipmentId: equipment.id,
        maintenanceType: 'preventive',
        priority: 'medium',
        scheduledFor: '2026-08-15',
        assignedTechnicianId: technician.id,
      })
    scheduleResponse.assertCreated()
    const scheduleId = (scheduleResponse.body() as { id: string }).id
    const record = await MaintenanceRecord.query()
      .where('maintenance_schedule_id', scheduleId)
      .firstOrFail()

    await client.patch(`/api/v1/maintenance/schedules/${scheduleId}/start`).loginAs(actor)

    const fixturePath = app.tmpPath(`history-evidence-${uniqueSuffix()}.pdf`)
    await writeFile(fixturePath, Buffer.from('%PDF-1.4 evidence'))
    const uploadResponse = await client
      .post(`/api/v1/maintenance/records/${record.id}/attachments`)
      .loginAs(actor)
      .field('stage', 'reception')
      .file('file', fixturePath)
    await rm(fixturePath, { force: true })
    uploadResponse.assertCreated()

    const historyResponse = await client
      .get(`/api/v1/maintenance/records/${record.id}/history`)
      .loginAs(actor)

    historyResponse.assertOk()
    const actions = (historyResponse.body() as Array<{ action: string }>).map((item) => item.action)
    assert.include(actions, 'maintenance_record.created')
    assert.include(actions, 'maintenance_schedule.created')
    assert.include(actions, 'maintenance_schedule.started')
    assert.include(actions, 'maintenance_record_attachment.uploaded')

    const equipmentGroup = await EquipmentGroup.create({
      name: `Grupo progreso ${uniqueSuffix()}`,
      description: 'Test group',
    })
    await equipmentGroup.related('equipment').sync([equipment.id])

    const groupsResponse = await client.get('/api/v1/equipment-groups').loginAs(actor)
    groupsResponse.assertOk()
    const foundGroup = (
      groupsResponse.body() as Array<{
        id: string
        progress?: { completed: number; percent: number; total: number }
      }>
    ).find((item) => item.id === equipmentGroup.id)

    assert.deepEqual(foundGroup?.progress, { completed: 0, percent: 0, total: 1 })
  })

  test('creates bulk maintenance schedules atomically and rolls back on invalid item', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const secondEquipment = await Equipment.create({
      internalCode: `EQ-BULK-${uniqueSuffix()}`,
      serial: `SN-BULK-${uniqueSuffix()}`,
      type: 'Monitor',
      ownershipType: 'owned',
      status: 'active',
    })
    const actor = await createActor(['maintenance.view', 'maintenance.create'])

    const failBulk = await client
      .post('/api/v1/maintenance/schedules/bulk')
      .loginAs(actor)
      .json({
        schedules: [
          {
            equipmentId: equipment.id,
            maintenanceType: 'preventive',
            scheduledFor: '2026-09-10',
          },
          {
            equipmentId: '00000000-0000-0000-0000-000000000000',
            maintenanceType: 'preventive',
            scheduledFor: '2026-09-10',
          },
        ],
      })
    failBulk.assertUnprocessableEntity()
    assert.isNull(await MaintenanceSchedule.findBy('equipment_id', equipment.id))

    const okBulk = await client
      .post('/api/v1/maintenance/schedules/bulk')
      .loginAs(actor)
      .json({
        schedules: [
          {
            equipmentId: equipment.id,
            maintenanceType: 'preventive',
            priority: 'high',
            scheduledFor: '2026-09-10',
            assignedTechnicianId: technician.id,
            notes: 'Bulk A',
          },
          {
            equipmentId: secondEquipment.id,
            maintenanceType: 'preventive',
            priority: 'medium',
            scheduledFor: '2026-09-10',
            notes: 'Bulk B',
          },
        ],
      })
    okBulk.assertCreated()
    const createdList = okBulk.body() as Array<{ id: string }>
    assert.equal(createdList.length, 2)
  })

  test('creates corrective maintenance from failure report and resolves failure + alert on closure', async ({
    assert,
    client,
  }) => {
    const { equipment } = await createEquipmentContext()
    const actor = await createActor([
      'failure_reports.view',
      'failure_reports.create',
      'failure_reports.manage',
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const failureResponse = await client.post('/api/v1/failure-reports').loginAs(actor).json({
      equipmentId: equipment.id,
      title: 'Falla de fuente',
      description: 'No enciende al presionar el boton.',
      priority: 'critical',
    })
    failureResponse.assertCreated()
    const failureId = (failureResponse.body() as { id: string }).id

    const createCorrective = await client
      .post(`/api/v1/failure-reports/${failureId}/maintenance`)
      .loginAs(actor)
    createCorrective.assertCreated()

    const { failureReport, maintenanceRecord } = createCorrective.body() as unknown as {
      failureReport: { id: string; maintenanceRecordId: string; status: string }
      maintenanceRecord: { id: string; maintenanceType: string; status: string }
    }
    assert.equal(failureReport.status, 'in_review')
    assert.equal(failureReport.maintenanceRecordId, maintenanceRecord.id)
    assert.equal(maintenanceRecord.maintenanceType, 'corrective')

    await equipment.refresh()
    assert.equal(equipment.status, 'in_maintenance')

    const closeResponse = await client
      .patch(`/api/v1/maintenance/records/${maintenanceRecord.id}/closure`)
      .loginAs(actor)
      .json({
        finalDestination: 'entregado',
        finalEquipmentState: 'Operativo',
      })
    closeResponse.assertOk()

    const updatedFailure = await FailureReport.findOrFail(failureId)
    const alert = await Alert.query()
      .where('alert_key', `damaged_equipment_reported:${failureId}`)
      .firstOrFail()

    assert.equal(updatedFailure.status, 'resolved')
    assert.exists(updatedFailure.closedAt)
    assert.equal(alert.status, 'resolved')
  })

  test('persists checklist, split costs, signature and computes KPI metrics', async ({
    assert,
    client,
  }) => {
    const { equipment, technician } = await createEquipmentContext()
    const actor = await createActor([
      'maintenance.view',
      'maintenance.create',
      'maintenance.update',
      'maintenance.close',
    ])

    const createResponse = await client.post('/api/v1/maintenance/records').loginAs(actor).json({
      equipmentId: equipment.id,
      maintenanceType: 'preventive',
      priority: 'medium',
      receivedAt: '2026-08-10',
      performedBy: technician.id,
    })
    createResponse.assertCreated()
    const recordId = (createResponse.body() as { id: string }).id

    const execResponse = await client
      .patch(`/api/v1/maintenance/records/${recordId}/execution`)
      .loginAs(actor)
      .json({
        actionsTaken: 'Limpieza y cambio de ventilador',
        componentsCost: 50000,
        cost: 80000,
        checklist: [
          { id: 'c1', label: 'Limpieza interna', checked: true },
          { id: 'c2', label: 'Pasta termica', checked: true },
        ],
      })
    execResponse.assertOk()

    const badSig = await client
      .patch(`/api/v1/maintenance/records/${recordId}/closure`)
      .loginAs(actor)
      .json({
        receivedSignatureImage: 'not-a-valid-image',
      })
    badSig.assertUnprocessableEntity()

    const validSignature =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    const closureResponse = await client
      .patch(`/api/v1/maintenance/records/${recordId}/closure`)
      .loginAs(actor)
      .json({
        closedAt: '2026-08-11',
        finalDestination: 'entregado',
        receivedByName: 'Laura Perez',
        receivedSignatureImage: validSignature,
      })
    closureResponse.assertOk()

    const saved = await MaintenanceRecord.findOrFail(recordId)
    assert.equal(saved.componentsCost, '50000.00')
    assert.equal(saved.cost, '80000.00')
    assert.equal(saved.receivedSignatureImage, validSignature)
    assert.equal(saved.checklist?.length, 2)
    assert.equal(saved.checklist?.[0]?.checked, true)

    const metricsResponse = await client
      .get('/api/v1/maintenance/records/metrics')
      .loginAs(actor)
      .qs({ equipmentId: equipment.id })
    metricsResponse.assertOk()

    assert.deepEqual(metricsResponse.body(), {
      avgResolutionHours: 24,
      completed: 1,
      complianceRate: 100,
      open: 0,
      total: 1,
      totalComponentsCost: 50000,
      totalCost: 130000,
      totalServiceCost: 80000,
    })
  })
})
