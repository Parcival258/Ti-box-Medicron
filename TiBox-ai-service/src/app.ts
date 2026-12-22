import express, { type NextFunction, type Request, type Response } from 'express'
import multer from 'multer'
import { timingSafeEqual } from 'node:crypto'
import { GeminiProvider } from './ai/gemini_provider.js'
import { LocalProvider } from './ai/local_provider.js'
import { AiOrchestrator } from './ai/orchestrator.js'
import type { CatalogContext } from './ai/schema.js'
import { SettingsManager, UpdateSettingsSchema } from './config/settings.js'
import type { TelegramUpdate } from './telegram/telegram_api.js'
import { TelegramBotService } from './telegram/telegram_bot_service.js'

export type AppDependencies = {
  geminiProvider?: GeminiProvider
  localProvider?: LocalProvider
  orchestrator?: AiOrchestrator
  serviceSecret?: string
  settingsManager: SettingsManager
  telegramBot: TelegramBotService
}

function safeEqual(left: string, right: string) {
  const leftBuf = Buffer.from(left)
  const rightBuf = Buffer.from(right)
  if (leftBuf.length !== rightBuf.length) return false
  return timingSafeEqual(leftBuf, rightBuf)
}

export function createApp(deps: AppDependencies) {
  const app = express()
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 20 * 1024 * 1024 },
  })

  const geminiProvider = deps.geminiProvider ?? new GeminiProvider()
  const localProvider = deps.localProvider ?? new LocalProvider()
  const orchestrator =
    deps.orchestrator ?? new AiOrchestrator(geminiProvider, localProvider)

  app.use(express.json({ limit: '5mb' }))

  app.get('/health', (_req: Request, res: Response) => {
    const publicSettings = deps.settingsManager.getPublic()
    res.json({
      status: 'ok',
      service: 'tibox-ai-service',
      aiMode: publicSettings.aiMode,
      primaryProvider: publicSettings.primaryProvider,
      geminiConfigured: publicSettings.gemini.hasApiKey,
      telegramEnabled: publicSettings.telegram.enabled,
      telegramMode: publicSettings.telegram.mode,
    })
  })

  // Webhook público para Telegram (validado por secret_token de Telegram si está configurado)
  app.post('/telegram/webhook', async (req: Request, res: Response) => {
    const settings = deps.settingsManager.get()
    if (!settings.telegram.enabled || settings.telegram.mode !== 'webhook') {
      res.status(404).json({ message: 'Webhook de Telegram no está activo' })
      return
    }

    if (settings.telegram.webhookSecret) {
      const provided = req.header('x-telegram-bot-api-secret-token')
      if (!provided || !safeEqual(provided, settings.telegram.webhookSecret)) {
        res.status(401).json({ message: 'Secret token de Telegram inválido' })
        return
      }
    }

    const update = req.body as TelegramUpdate
    void deps.telegramBot.handleUpdate(update).catch((error) => {
      console.error('[Telegram Webhook] Error:', error)
    })

    res.json({ ok: true })
  })

  // Middleware de autenticación interna entre TiBox-backend y TiBox-ai-service
  const requireServiceToken = (req: Request, res: Response, next: NextFunction) => {
    const expected = deps.serviceSecret ?? process.env.AI_SERVICE_SECRET ?? ''
    if (!expected) {
      res.status(503).json({
        message: 'AI_SERVICE_SECRET no está configurado en TiBox-ai-service.',
      })
      return
    }

    const provided = req.header('x-service-token')
    if (!provided || !safeEqual(provided, expected)) {
      res.status(401).json({ message: 'Token de servicio inválido' })
      return
    }

    next()
  }

  app.get('/config', requireServiceToken, (_req: Request, res: Response) => {
    res.json(deps.settingsManager.getPublic())
  })

  app.put('/config', requireServiceToken, async (req: Request, res: Response) => {
    try {
      const parsed = UpdateSettingsSchema.parse(req.body)
      const updated = await deps.settingsManager.update(parsed)
      await deps.telegramBot.reload(updated)
      res.json(deps.settingsManager.getPublic())
    } catch (error) {
      res.status(422).json({
        message: error instanceof Error ? error.message : 'Configuración inválida',
      })
    }
  })

  app.post('/config/test', requireServiceToken, async (req: Request, res: Response) => {
    const target = String((req.body as { target?: string } | undefined)?.target ?? 'all')
    const settings = deps.settingsManager.get()

    const results: Record<string, unknown> = {}

    if (target === 'gemini' || target === 'all') {
      results.gemini = await geminiProvider.testConnection(settings.gemini)
    }

    if (target === 'whisper' || target === 'all') {
      results.whisper = await localProvider.testWhisper(settings.local)
    }

    if (target === 'ollama' || target === 'all') {
      results.ollama = await localProvider.testOllama(settings.local)
    }

    if (target === 'telegram' || target === 'all') {
      results.telegram = await deps.telegramBot.testConnection(settings)
    }

    res.json({
      target,
      results,
    })
  })

  app.post(
    '/analyze/voice',
    requireServiceToken,
    upload.single('audio'),
    async (req: Request, res: Response) => {
      if (!req.file) {
        res.status(422).json({ message: 'Falta el archivo de audio en el campo "audio".' })
        return
      }

      let context: CatalogContext | undefined
      if (typeof req.body?.context === 'string' && req.body.context.trim()) {
        try {
          context = JSON.parse(req.body.context) as CatalogContext
        } catch {
          res.status(422).json({ message: 'El campo context no es JSON válido.' })
          return
        }
      }

      const referenceTime =
        typeof req.body?.referenceTime === 'string' && req.body.referenceTime.trim()
          ? req.body.referenceTime.trim()
          : undefined

      try {
        const result = await orchestrator.analyzeVoice(
          {
            audioBuffer: req.file.buffer,
            fileName: req.file.originalname || 'voice-note.webm',
            mimeType: req.file.mimetype || 'audio/webm',
            context,
            referenceTime,
          },
          deps.settingsManager.get()
        )
        res.json(result)
      } catch (error) {
        res.status(502).json({
          message: error instanceof Error ? error.message : 'Error analizando la nota de voz',
        })
      }
    }
  )

  app.post('/analyze/text', requireServiceToken, async (req: Request, res: Response) => {
    const body = req.body as
      | { context?: CatalogContext; referenceTime?: string; text?: string }
      | undefined
    const text = body?.text?.trim()
    if (!text) {
      res.status(422).json({ message: 'El campo "text" es obligatorio.' })
      return
    }

    try {
      const result = await orchestrator.analyzeText(
        {
          text,
          context: body?.context,
          referenceTime: body?.referenceTime?.trim() || undefined,
        },
        deps.settingsManager.get()
      )
      res.json(result)
    } catch (error) {
      res.status(502).json({
        message: error instanceof Error ? error.message : 'Error analizando el texto',
      })
    }
  })

  app.post('/reports/executive-summary', requireServiceToken, async (req: Request, res: Response) => {
    const payload = (req.body ?? {}) as Record<string, unknown>
    const result = await orchestrator.generateExecutiveSummary(
      payload,
      deps.settingsManager.get()
    )
    res.json(result)
  })

  return app
}
