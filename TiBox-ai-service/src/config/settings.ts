import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'

export const AiModeSchema = z.enum(['gemini', 'local', 'auto'])
export const PrimaryProviderSchema = z.enum(['gemini', 'local'])
export const TelegramModeSchema = z.enum(['polling', 'webhook'])

export const ServiceSettingsSchema = z.object({
  aiMode: AiModeSchema.default('gemini'),
  primaryProvider: PrimaryProviderSchema.default('gemini'),
  gemini: z.object({
    apiKey: z.string().nullable().default(null),
    model: z.string().min(2).default('gemini-3.5-flash-lite'),
    timeoutMs: z.number().int().min(3000).max(120000).default(45000),
  }),
  local: z.object({
    whisperUrl: z.string().default('http://127.0.0.1:8000'),
    whisperModel: z.string().min(1).default('small'),
    whisperLanguage: z.string().min(2).default('es'),
    ollamaUrl: z.string().default('http://127.0.0.1:11434'),
    ollamaModel: z.string().min(1).default('qwen2.5:7b'),
    timeoutMs: z.number().int().min(3000).max(180000).default(60000),
  }),
  telegram: z.object({
    enabled: z.boolean().default(false),
    mode: TelegramModeSchema.default('polling'),
    botToken: z.string().nullable().default(null),
    webhookUrl: z.string().nullable().default(null),
    webhookSecret: z.string().nullable().default(null),
    pollingIntervalMs: z.number().int().min(1000).max(30000).default(2500),
  }),
})

export type ServiceSettings = z.infer<typeof ServiceSettingsSchema>

export const UpdateSettingsSchema = z.object({
  aiMode: AiModeSchema.optional(),
  primaryProvider: PrimaryProviderSchema.optional(),
  gemini: z
    .object({
      apiKey: z.string().nullable().optional(),
      model: z.string().min(2).optional(),
      timeoutMs: z.number().int().min(3000).max(120000).optional(),
    })
    .optional(),
  local: z
    .object({
      whisperUrl: z.string().optional(),
      whisperModel: z.string().min(1).optional(),
      whisperLanguage: z.string().min(2).optional(),
      ollamaUrl: z.string().optional(),
      ollamaModel: z.string().min(1).optional(),
      timeoutMs: z.number().int().min(3000).max(180000).optional(),
    })
    .optional(),
  telegram: z
    .object({
      enabled: z.boolean().optional(),
      mode: TelegramModeSchema.optional(),
      botToken: z.string().nullable().optional(),
      webhookUrl: z.string().nullable().optional(),
      webhookSecret: z.string().nullable().optional(),
      pollingIntervalMs: z.number().int().min(1000).max(30000).optional(),
    })
    .optional(),
})

export type UpdateSettingsPayload = z.infer<typeof UpdateSettingsSchema>

export type PublicSettings = {
  aiMode: ServiceSettings['aiMode']
  gemini: {
    apiKeyPreview: string | null
    hasApiKey: boolean
    model: string
    timeoutMs: number
  }
  local: ServiceSettings['local']
  primaryProvider: ServiceSettings['primaryProvider']
  telegram: {
    botTokenPreview: string | null
    enabled: boolean
    hasBotToken: boolean
    hasWebhookSecret: boolean
    mode: 'polling' | 'webhook'
    pollingIntervalMs: number
    webhookUrl: string | null
  }
}

function maskSecret(value: string | null | undefined): string | null {
  if (!value || value.trim().length === 0) return null
  const clean = value.trim()
  if (clean.length <= 8) return '••••'
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`
}

function buildDefaultsFromEnv(): ServiceSettings {
  return ServiceSettingsSchema.parse({
    aiMode: process.env.AI_MODE || 'gemini',
    primaryProvider: process.env.AI_PRIMARY_PROVIDER || 'gemini',
    gemini: {
      apiKey: process.env.GEMINI_API_KEY?.trim() || null,
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      timeoutMs: Number(process.env.GEMINI_TIMEOUT_MS || 45000),
    },
    local: {
      whisperUrl: process.env.LOCAL_WHISPER_URL || 'http://127.0.0.1:8000',
      whisperModel: process.env.LOCAL_WHISPER_MODEL || 'small',
      whisperLanguage: process.env.LOCAL_WHISPER_LANGUAGE || 'es',
      ollamaUrl: process.env.LOCAL_OLLAMA_URL || 'http://127.0.0.1:11434',
      ollamaModel: process.env.LOCAL_OLLAMA_MODEL || 'qwen2.5:7b',
      timeoutMs: Number(process.env.LOCAL_TIMEOUT_MS || 60000),
    },
    telegram: {
      enabled: process.env.TELEGRAM_ENABLED === 'true',
      mode: process.env.TELEGRAM_MODE === 'webhook' ? 'webhook' : 'polling',
      botToken: process.env.TELEGRAM_BOT_TOKEN?.trim() || null,
      webhookUrl: process.env.TELEGRAM_WEBHOOK_URL?.trim() || null,
      webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || null,
      pollingIntervalMs: Number(process.env.TELEGRAM_POLLING_INTERVAL_MS || 2500),
    },
  })
}

export class SettingsManager {
  private current: ServiceSettings
  private readonly filePath: string

  constructor(filePath = process.env.SETTINGS_FILE_PATH || './storage/settings.json') {
    this.filePath = resolve(filePath)
    this.current = buildDefaultsFromEnv()
  }

  async load(): Promise<ServiceSettings> {
    const defaults = buildDefaultsFromEnv()

    try {
      const raw = await readFile(this.filePath, 'utf8')
      const parsed = JSON.parse(raw) as Record<string, unknown>
      this.current = ServiceSettingsSchema.parse({
        ...defaults,
        ...parsed,
        gemini: { ...defaults.gemini, ...(parsed.gemini as object | undefined) },
        local: { ...defaults.local, ...(parsed.local as object | undefined) },
        telegram: { ...defaults.telegram, ...(parsed.telegram as object | undefined) },
      })
    } catch {
      this.current = defaults
    }

    return this.current
  }

  get(): ServiceSettings {
    return this.current
  }

  getPublic(): PublicSettings {
    return {
      aiMode: this.current.aiMode,
      primaryProvider: this.current.primaryProvider,
      gemini: {
        hasApiKey: Boolean(this.current.gemini.apiKey),
        apiKeyPreview: maskSecret(this.current.gemini.apiKey),
        model: this.current.gemini.model,
        timeoutMs: this.current.gemini.timeoutMs,
      },
      local: { ...this.current.local },
      telegram: {
        enabled: this.current.telegram.enabled,
        mode: this.current.telegram.mode,
        hasBotToken: Boolean(this.current.telegram.botToken),
        botTokenPreview: maskSecret(this.current.telegram.botToken),
        webhookUrl: this.current.telegram.webhookUrl,
        hasWebhookSecret: Boolean(this.current.telegram.webhookSecret),
        pollingIntervalMs: this.current.telegram.pollingIntervalMs,
      },
    }
  }

  async update(patch: UpdateSettingsPayload): Promise<ServiceSettings> {
    const validated = UpdateSettingsSchema.parse(patch)

    const nextGeminiApiKey =
      validated.gemini?.apiKey === undefined
        ? this.current.gemini.apiKey
        : validated.gemini.apiKey?.trim() || null

    const nextBotToken =
      validated.telegram?.botToken === undefined
        ? this.current.telegram.botToken
        : validated.telegram.botToken?.trim() || null

    const nextWebhookSecret =
      validated.telegram?.webhookSecret === undefined
        ? this.current.telegram.webhookSecret
        : validated.telegram.webhookSecret?.trim() || null

    const nextWebhookUrl =
      validated.telegram?.webhookUrl === undefined
        ? this.current.telegram.webhookUrl
        : validated.telegram.webhookUrl?.trim() || null

    const merged = ServiceSettingsSchema.parse({
      aiMode: validated.aiMode ?? this.current.aiMode,
      primaryProvider: validated.primaryProvider ?? this.current.primaryProvider,
      gemini: {
        ...this.current.gemini,
        ...validated.gemini,
        apiKey: nextGeminiApiKey,
      },
      local: {
        ...this.current.local,
        ...validated.local,
      },
      telegram: {
        ...this.current.telegram,
        ...validated.telegram,
        botToken: nextBotToken,
        webhookUrl: nextWebhookUrl,
        webhookSecret: nextWebhookSecret,
      },
    })

    await mkdir(dirname(this.filePath), { recursive: true })
    await writeFile(this.filePath, JSON.stringify(merged, null, 2), 'utf8')
    this.current = merged
    return this.current
  }
}
