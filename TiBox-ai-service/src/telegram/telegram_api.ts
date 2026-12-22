export type TelegramUser = {
  first_name?: string
  id: number
  username?: string
}

export type TelegramChat = {
  id: number
  type: string
}

export type TelegramVoice = {
  duration?: number
  file_id: string
  file_size?: number
  mime_type?: string
}

export type TelegramAudio = {
  duration?: number
  file_id: string
  file_name?: string
  file_size?: number
  mime_type?: string
}

export type TelegramMessage = {
  audio?: TelegramAudio
  chat: TelegramChat
  date?: number
  from?: TelegramUser
  message_id: number
  text?: string
  voice?: TelegramVoice
}

export type TelegramCallbackQuery = {
  data?: string
  from: TelegramUser
  id: string
  message?: TelegramMessage
}

export type TelegramUpdate = {
  callback_query?: TelegramCallbackQuery
  message?: TelegramMessage
  update_id: number
}

export type InlineKeyboardMarkup = {
  inline_keyboard: Array<Array<{ callback_data: string; text: string }>>
}

export class TelegramApiClient {
  async getMe(botToken: string) {
    return this.call<{ first_name: string; id: number; username: string }>(botToken, 'getMe')
  }

  async getUpdates(botToken: string, offset: number, timeoutSec = 25, signal?: AbortSignal) {
    return this.call<TelegramUpdate[]>(
      botToken,
      'getUpdates',
      {
        offset,
        timeout: timeoutSec,
        allowed_updates: ['message', 'callback_query'],
      },
      signal,
      (timeoutSec + 10) * 1000
    )
  }

  async setWebhook(botToken: string, url: string, secretToken?: string | null) {
    return this.call<boolean>(botToken, 'setWebhook', {
      url,
      ...(secretToken ? { secret_token: secretToken } : {}),
      allowed_updates: ['message', 'callback_query'],
    })
  }

  async deleteWebhook(botToken: string) {
    return this.call<boolean>(botToken, 'deleteWebhook', { drop_pending_updates: false })
  }

  async sendMessage(
    botToken: string,
    chatId: string | number,
    text: string,
    replyMarkup?: InlineKeyboardMarkup,
    replyToMessageId?: number
  ) {
    return this.call<TelegramMessage>(botToken, 'sendMessage', {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      ...(replyToMessageId ? { reply_to_message_id: replyToMessageId } : {}),
    })
  }

  async editMessageText(
    botToken: string,
    chatId: string | number,
    messageId: number,
    text: string,
    replyMarkup?: InlineKeyboardMarkup
  ) {
    return this.call<TelegramMessage | boolean>(botToken, 'editMessageText', {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    })
  }

  async answerCallbackQuery(botToken: string, callbackQueryId: string, text?: string) {
    return this.call<boolean>(botToken, 'answerCallbackQuery', {
      callback_query_id: callbackQueryId,
      ...(text ? { text } : {}),
    })
  }

  async downloadFile(botToken: string, fileId: string) {
    const fileInfo = await this.call<{ file_path?: string; file_size?: number }>(
      botToken,
      'getFile',
      { file_id: fileId }
    )

    if (!fileInfo.file_path) {
      throw new Error('Telegram no devolvió la ruta del archivo de audio.')
    }

    const fileUrl = `https://api.telegram.org/file/bot${botToken}/${fileInfo.file_path}`
    const res = await fetch(fileUrl, { signal: AbortSignal.timeout(30000) })
    if (!res.ok) {
      throw new Error(`Error descargando audio de Telegram (HTTP ${res.status})`)
    }

    const arrayBuffer = await res.arrayBuffer()
    return {
      buffer: Buffer.from(arrayBuffer),
      filePath: fileInfo.file_path,
    }
  }

  private async call<T>(
    botToken: string,
    method: string,
    payload?: Record<string, unknown>,
    signal?: AbortSignal,
    timeoutMs = 15000
  ): Promise<T> {
    const url = `https://api.telegram.org/bot${botToken}/${method}`
    const composedSignal = signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)])
      : AbortSignal.timeout(timeoutMs)

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload ?? {}),
      signal: composedSignal,
    })

    const data = (await response.json()) as {
      description?: string
      ok: boolean
      result?: T
    }

    if (!response.ok || !data.ok) {
      throw new Error(data.description || `Telegram API error HTTP ${response.status}`)
    }

    return data.result as T
  }
}
