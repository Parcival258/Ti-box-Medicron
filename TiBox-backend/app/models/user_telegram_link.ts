import User from '#models/user'
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'

export default class UserTelegramLink extends BaseModel {
  @column({ isPrimary: true })
  declare id: string

  @column()
  declare userId: string

  @column()
  declare telegramChatId: string | null

  @column()
  declare telegramUserId: string | null

  @column()
  declare telegramUsername: string | null

  @column()
  declare telegramFirstName: string | null

  @column()
  declare linkCode: string | null

  @column.dateTime()
  declare linkCodeExpiresAt: DateTime | null

  @column.dateTime()
  declare linkedAt: DateTime | null

  @column()
  declare isActive: boolean

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => User, {
    foreignKey: 'userId',
  })
  declare user: BelongsTo<typeof User>
}
