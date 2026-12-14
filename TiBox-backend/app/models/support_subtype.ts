import SupportCategory from '#models/support_category'
import SupportTicket from '#models/support_ticket'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical'

export default class SupportSubtype extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare categoryId: string

  @column()
  declare name: string

  @column()
  declare slug: string

  @column()
  declare description: string | null

  @column()
  declare defaultPriority: SupportTicketPriority

  @column()
  declare isActive: boolean

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => SupportCategory, {
    foreignKey: 'categoryId',
  })
  declare category: BelongsTo<typeof SupportCategory>

  @hasMany(() => SupportTicket, {
    foreignKey: 'subtypeId',
  })
  declare tickets: HasMany<typeof SupportTicket>
}
