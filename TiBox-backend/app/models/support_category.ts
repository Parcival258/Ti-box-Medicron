import SupportSubtype from '#models/support_subtype'
import SupportTicket from '#models/support_ticket'
import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'

export default class SupportCategory extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare name: string

  @column()
  declare slug: string

  @column()
  declare description: string | null

  @column()
  declare color: string | null

  @column()
  declare isActive: boolean

  @column()
  declare sortOrder: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @hasMany(() => SupportSubtype, {
    foreignKey: 'categoryId',
  })
  declare subtypes: HasMany<typeof SupportSubtype>

  @hasMany(() => SupportTicket, {
    foreignKey: 'categoryId',
  })
  declare tickets: HasMany<typeof SupportTicket>
}
