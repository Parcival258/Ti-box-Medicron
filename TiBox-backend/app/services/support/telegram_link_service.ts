import UserTelegramLink from '#models/user_telegram_link'
import { DateTime } from 'luxon'
import { randomInt } from 'node:crypto'

export type VerifyTelegramLinkPayload = {
  code: string
  telegramChatId: string
  telegramFirstName?: string | null
  telegramUserId?: string | null
  telegramUsername?: string | null
}

export default class TelegramLinkService {
  async getForUser(userId: string) {
    const link = await UserTelegramLink.findBy('userId', userId)
    if (!link) {
      return {
        linked: false,
        telegramChatId: null,
        telegramUsername: null,
        telegramFirstName: null,
        linkedAt: null,
        linkCode: null,
        linkCodeExpiresAt: null,
      }
    }

    const now = DateTime.local()
    const hasValidCode =
      Boolean(link.linkCode) &&
      Boolean(link.linkCodeExpiresAt) &&
      link.linkCodeExpiresAt! > now

    return {
      linked: Boolean(link.telegramChatId && link.isActive),
      telegramChatId: link.telegramChatId,
      telegramUsername: link.telegramUsername,
      telegramFirstName: link.telegramFirstName,
      linkedAt: link.linkedAt?.toISO() ?? null,
      linkCode: hasValidCode ? link.linkCode : null,
      linkCodeExpiresAt: hasValidCode ? link.linkCodeExpiresAt?.toISO() ?? null : null,
    }
  }

  async generateLinkCode(userId: string) {
    const code = String(randomInt(100000, 999999))
    const expiresAt = DateTime.local().plus({ minutes: 15 })

    let link = await UserTelegramLink.findBy('userId', userId)
    if (!link) {
      link = await UserTelegramLink.create({
        userId,
        linkCode: code,
        linkCodeExpiresAt: expiresAt,
        isActive: true,
      })
    } else {
      link.linkCode = code
      link.linkCodeExpiresAt = expiresAt
      link.isActive = true
      await link.save()
    }

    return this.getForUser(userId)
  }

  async unlink(userId: string) {
    const link = await UserTelegramLink.findBy('userId', userId)
    if (!link) {
      return this.getForUser(userId)
    }

    link.telegramChatId = null
    link.telegramUserId = null
    link.telegramUsername = null
    link.telegramFirstName = null
    link.linkedAt = null
    link.linkCode = null
    link.linkCodeExpiresAt = null
    link.isActive = false
    await link.save()

    return this.getForUser(userId)
  }

  async verifyAndLink(payload: VerifyTelegramLinkPayload) {
    const cleanCode = payload.code.trim()
    const link = await UserTelegramLink.query()
      .where('link_code', cleanCode)
      .preload('user')
      .first()

    if (!link || !link.linkCodeExpiresAt || link.linkCodeExpiresAt <= DateTime.local()) {
      return null
    }

    const previousOwner = await UserTelegramLink.query()
      .where('telegram_chat_id', payload.telegramChatId)
      .whereNot('id', link.id)
      .first()

    if (previousOwner) {
      previousOwner.telegramChatId = null
      previousOwner.telegramUserId = null
      previousOwner.telegramUsername = null
      previousOwner.telegramFirstName = null
      previousOwner.linkedAt = null
      previousOwner.isActive = false
      await previousOwner.save()
    }

    link.telegramChatId = payload.telegramChatId
    link.telegramUserId = payload.telegramUserId ?? null
    link.telegramUsername = payload.telegramUsername ?? null
    link.telegramFirstName = payload.telegramFirstName ?? null
    link.linkedAt = DateTime.local()
    link.linkCode = null
    link.linkCodeExpiresAt = null
    link.isActive = true
    await link.save()

    return {
      userId: link.userId,
      userName: link.user?.name ?? 'Técnico',
      userEmail: link.user?.email ?? null,
      telegramChatId: link.telegramChatId,
      telegramUsername: link.telegramUsername,
    }
  }

  async findUserByChatId(telegramChatId: string) {
    const link = await UserTelegramLink.query()
      .where('telegram_chat_id', telegramChatId)
      .where('is_active', true)
      .preload('user', (userQuery) => {
        userQuery.where('is_active', true).whereNull('deleted_at')
      })
      .first()

    if (!link || !link.user) {
      return null
    }

    return {
      userId: link.user.id,
      userName: link.user.name,
      userEmail: link.user.email,
      telegramChatId: link.telegramChatId,
    }
  }
}
