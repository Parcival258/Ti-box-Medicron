import Equipment from '#models/equipment'
import FailureReport from '#models/failure_report'
import Headquarter from '#models/headquarter'
import Location from '#models/location'
import MaintenanceRecord from '#models/maintenance_record'
import SupportCategory from '#models/support_category'
import SupportSubtype, { type SupportTicketPriority } from '#models/support_subtype'
import User from '#models/user'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'

export type SupportTicketStatus = 'draft' | 'open' | 'in_progress' | 'resolved' | 'discarded'
export type SupportTicketSource = 'manual' | 'voice_pwa' | 'telegram_voice' | 'telegram_text'

export default class SupportTicket extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare ticketNumber: number

  @column()
  declare title: string

  @column()
  declare problemSummary: string

  @column()
  declare resolutionSummary: string | null

  @column()
  declare categoryId: string | null

  @column()
  declare subtypeId: string | null

  @column()
  declare priority: SupportTicketPriority

  @column()
  declare status: SupportTicketStatus

  @column()
  declare source: SupportTicketSource

  @column()
  declare headquarterId: string | null

  @column()
  declare locationId: string | null

  @column()
  declare equipmentId: string | null

  @column()
  declare failureReportId: string | null

  @column()
  declare maintenanceRecordId: string | null

  @column()
  declare requesterUserId: string | null

  @column()
  declare requesterName: string | null

  @column()
  declare handledBy: string | null

  @column()
  declare createdBy: string | null

  @column()
  declare durationMinutes: number | null

  @column.dateTime()
  declare occurredAt: DateTime

  @column.dateTime()
  declare resolvedAt: DateTime | null

  @column()
  declare rawTranscript: string | null

  @column()
  declare aiProvider: string | null

  @column()
  declare aiConfidence: number | null

  @column()
  declare aiExtractedPayload: Record<string, unknown> | null

  @column()
  declare audioFilePath: string | null

  @column()
  declare audioFileName: string | null

  @column()
  declare audioMimeType: string | null

  @column()
  declare audioSizeBytes: number | null

  @column()
  declare telegramChatId: string | null

  @column()
  declare telegramMessageId: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => SupportCategory, {
    foreignKey: 'categoryId',
  })
  declare category: BelongsTo<typeof SupportCategory>

  @belongsTo(() => SupportSubtype, {
    foreignKey: 'subtypeId',
  })
  declare subtype: BelongsTo<typeof SupportSubtype>

  @belongsTo(() => Headquarter, {
    foreignKey: 'headquarterId',
  })
  declare headquarter: BelongsTo<typeof Headquarter>

  @belongsTo(() => Location, {
    foreignKey: 'locationId',
  })
  declare location: BelongsTo<typeof Location>

  @belongsTo(() => Equipment, {
    foreignKey: 'equipmentId',
  })
  declare equipment: BelongsTo<typeof Equipment>

  @belongsTo(() => FailureReport, {
    foreignKey: 'failureReportId',
  })
  declare failureReport: BelongsTo<typeof FailureReport>

  @belongsTo(() => MaintenanceRecord, {
    foreignKey: 'maintenanceRecordId',
  })
  declare maintenanceRecord: BelongsTo<typeof MaintenanceRecord>

  @belongsTo(() => User, {
    foreignKey: 'requesterUserId',
  })
  declare requesterUser: BelongsTo<typeof User>

  @belongsTo(() => User, {
    foreignKey: 'handledBy',
  })
  declare handler: BelongsTo<typeof User>

  @belongsTo(() => User, {
    foreignKey: 'createdBy',
  })
  declare creator: BelongsTo<typeof User>
}
