import { mkdtemp, rm } from 'node:fs/promises'
import type { Server } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { GeminiProvider } from '../src/ai/gemini_provider.js'
import { LocalProvider } from '../src/ai/local_provider.js'
import { AiOrchestrator } from '../src/ai/orchestrator.js'
import { buildTextExtractionPrompt, buildVoiceExtractionPrompt } from '../src/ai/prompt.js'
import { createApp } from '../src/app.js'
import { SettingsManager } from '../src/config/settings.js'
import type { BackendSupportClient } from '../src/telegram/backend_client.js'
import type { TelegramApiClient } from '../src/telegram/telegram_api.js'
import { TelegramBotService } from '../src/telegram/telegram_bot_service.js'

const sampleExtraction = {
  transcript: 'En sede norte facturación destrabé la impresora térmica en 15 minutos.',
  title: 'Atasco en impresora térmica de facturación',
  problemSummary: 'La impresora térmica presentó atasco de papel.',
  resolutionSummary: 'Se retiró el papel atascado y se probó impresión.',
  categorySlug: 'impresoras',
  subtypeSlug: 'atasco-de-papel',
  priority: 'medium' as const,
  suggestedStatus: 'resolved' as const,
  durationMinutes: 15,
  occurredAt: null,
  headquarterName: 'Sede Norte',
  locationHint: 'Facturación',
  equipmentHint: null,
  requesterName: null,
  confidence: 0.93,
}

async function createTempSettings(initialPatch?: Record<string, unknown>) {
  const dir = await mkdtemp(join(tmpdir(), 'tibox-ai-test-'))
  const filePath = join(dir, 'settings.json')
  const manager = new SettingsManager(filePath)
  await manager.load()
  if (initialPatch) {
    await manager.update(initialPatch as never)
  }
  return { dir, manager }
}

async function startTestServer(app: ReturnType<typeof createApp>) {
  return new Promise<{ server: Server; url: string }>((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const address = server.address()
      if (address && typeof address !== 'string') {
        resolve({ server, url: `http://127.0.0.1:${address.port}` })
      }
    })
  })
}

describe('TiBox AI Service', () => {
  const cleanupDirs: string[] = []
  const servers: Server[] = []

  afterEach(async () => {
    vi.unstubAllGlobals()
    for (const server of servers.splice(0)) {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
    for (const dir of cleanupDirs.splice(0)) {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('masks secrets in public settings and persists updates', async () => {
    const { dir, manager } = await createTempSettings()
    cleanupDirs.push(dir)

    await manager.update({
      aiMode: 'auto',
      primaryProvider: 'local',
      gemini: { apiKey: 'AIzaSyTestSecretKey12345', model: 'gemini-3.5-flash-lite' },
      telegram: { enabled: true, botToken: '123456:ABCDEF-token-secret', webhookSecret: 'wh-sec' },
    })

    const pub = manager.getPublic()
    expect(pub.aiMode).toBe('auto')
    expect(pub.primaryProvider).toBe('local')
    expect(pub.gemini.hasApiKey).toBe(true)
    expect(pub.gemini.apiKeyPreview).toBe('AIza••••2345')
    expect(pub.telegram.hasBotToken).toBe(true)
    expect(pub.telegram.botTokenPreview).toBe('1234••••cret')
    expect(pub.telegram.hasWebhookSecret).toBe(true)
    expect(JSON.stringify(pub)).not.toContain('AIzaSyTestSecretKey12345')
    expect(JSON.stringify(pub)).not.toContain('123456:ABCDEF-token-secret')
  })

  it('processes voice in gemini mode, local mode (Whisper+Ollama) and auto fallback', async () => {
    const { dir, manager } = await createTempSettings({
      gemini: { apiKey: 'fake-gemini-key', model: 'gemini-3.5-flash-lite' },
    })
    cleanupDirs.push(dir)

    const createInteractionMock = vi.fn().mockResolvedValue({
      output_text: JSON.stringify(sampleExtraction),
    })

    const gemini = new GeminiProvider(() => ({
      interactions: { create: createInteractionMock },
    }) as never)

    const fetchMock = vi.fn(async (input: string | URL) => {
      const url = String(input)
      if (url.endsWith('/v1/audio/transcriptions')) {
        return new Response(JSON.stringify({ text: sampleExtraction.transcript }), { status: 200 })
      }
      if (url.endsWith('/api/chat')) {
        return new Response(
          JSON.stringify({ message: { content: JSON.stringify(sampleExtraction) } }),
          { status: 200 }
        )
      }
      return new Response('not found', { status: 404 })
    })
    vi.stubGlobal('fetch', fetchMock)

    const local = new LocalProvider()
    const orchestrator = new AiOrchestrator(gemini, local)

    // 1. Gemini mode
    const geminiResult = await orchestrator.analyzeVoice(
      {
        audioBuffer: Buffer.from('fake-audio'),
        fileName: 'nota.webm',
        mimeType: 'audio/webm',
      },
      manager.get()
    )
    expect(geminiResult.providerUsed).toBe('gemini:gemini-3.5-flash-lite')
    expect(geminiResult.fallbackUsed).toBe(false)
    expect(geminiResult.extracted.categorySlug).toBe('impresoras')
    expect(createInteractionMock).toHaveBeenCalledTimes(1)

    // 2. Local mode (Whisper + Ollama)
    await manager.update({ aiMode: 'local' })
    const localResult = await orchestrator.analyzeVoice(
      {
        audioBuffer: Buffer.from('fake-audio'),
        fileName: 'nota.ogg',
        mimeType: 'audio/ogg',
      },
      manager.get()
    )
    expect(localResult.providerUsed).toContain('local:')
    expect(localResult.fallbackUsed).toBe(false)
    expect(localResult.extracted.subtypeSlug).toBe('atasco-de-papel')

    // 3. Auto mode with primary=local failing and falling back to Gemini
    await manager.update({ aiMode: 'auto', primaryProvider: 'local' })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('whisper down', { status: 503 }))
    )

    const fallbackResult = await orchestrator.analyzeVoice(
      {
        audioBuffer: Buffer.from('fake-audio'),
        fileName: 'nota.webm',
        mimeType: 'audio/webm',
      },
      manager.get()
    )
    expect(fallbackResult.providerUsed).toBe('gemini:gemini-3.5-flash-lite')
    expect(fallbackResult.fallbackUsed).toBe(true)
    expect(fallbackResult.fallbackReason).toContain('local:')
  })

  it('protects internal HTTP endpoints with X-Service-Token and handles analyze + webhook', async () => {
    const { dir, manager } = await createTempSettings({
      aiMode: 'gemini',
      gemini: { apiKey: 'fake-key', model: 'gemini-3.5-flash-lite' },
      telegram: { enabled: true, mode: 'webhook', botToken: 'tg-token', webhookSecret: 'tg-sec' },
    })
    cleanupDirs.push(dir)

    const gemini = new GeminiProvider(() => ({
      interactions: {
        create: vi.fn().mockResolvedValue({ output_text: JSON.stringify(sampleExtraction) }),
      },
    }) as never)
    const local = new LocalProvider()
    const orchestrator = new AiOrchestrator(gemini, local)
    const telegramBot = new TelegramBotService(manager, orchestrator)
    const handleUpdateSpy = vi.spyOn(telegramBot, 'handleUpdate').mockResolvedValue()

    const app = createApp({
      geminiProvider: gemini,
      localProvider: local,
      orchestrator,
      serviceSecret: 'shared-secret',
      settingsManager: manager,
      telegramBot,
    })

    const { server, url } = await startTestServer(app)
    servers.push(server)

    // Health is public
    const healthRes = await fetch(`${url}/health`)
    expect(healthRes.status).toBe(200)

    // Config without token -> 401
    const unauthConfig = await fetch(`${url}/config`)
    expect(unauthConfig.status).toBe(401)

    // Analyze text with valid token -> 200
    const textRes = await fetch(`${url}/analyze/text`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Token': 'shared-secret',
      },
      body: JSON.stringify({
        text: 'Destrabé la impresora de facturación en 15 minutos',
      }),
    })
    expect(textRes.status).toBe(200)
    const textBody = (await textRes.json()) as { extracted: { categorySlug: string } }
    expect(textBody.extracted.categorySlug).toBe('impresoras')

    // Analyze voice multipart with valid token -> 200
    const formData = new FormData()
    formData.append('audio', new Blob([new Uint8Array([1, 2, 3])], { type: 'audio/webm' }), 'nota.webm')
    const voiceRes = await fetch(`${url}/analyze/voice`, {
      method: 'POST',
      headers: { 'X-Service-Token': 'shared-secret' },
      body: formData,
    })
    expect(voiceRes.status).toBe(200)

    // Telegram webhook rejects wrong secret and accepts valid secret
    const badWh = await fetch(`${url}/telegram/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Bot-Api-Secret-Token': 'wrong',
      },
      body: JSON.stringify({ update_id: 1 }),
    })
    expect(badWh.status).toBe(401)

    const okWh = await fetch(`${url}/telegram/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Telegram-Bot-Api-Secret-Token': 'tg-sec',
      },
      body: JSON.stringify({ update_id: 2 }),
    })
    expect(okWh.status).toBe(200)
    expect(handleUpdateSpy).toHaveBeenCalledTimes(1)
  })

  it('handles Telegram /vincular, voice notes and inline button callbacks', async () => {
    const { dir, manager } = await createTempSettings({
      aiMode: 'gemini',
      gemini: { apiKey: 'fake-key', model: 'gemini-3.5-flash-lite' },
      telegram: { enabled: true, mode: 'polling', botToken: 'tg-token' },
    })
    cleanupDirs.push(dir)

    const gemini = new GeminiProvider(() => ({
      interactions: {
        create: vi.fn().mockResolvedValue({ output_text: JSON.stringify(sampleExtraction) }),
      },
    }) as never)
    const orchestrator = new AiOrchestrator(gemini, new LocalProvider())

    const telegramApiMock = {
      sendMessage: vi.fn().mockResolvedValue({ message_id: 90 }),
      editMessageText: vi.fn().mockResolvedValue(true),
      answerCallbackQuery: vi.fn().mockResolvedValue(true),
      downloadFile: vi.fn().mockResolvedValue({
        buffer: Buffer.from('ogg-bytes'),
        filePath: 'voice/file_1.ogg',
      }),
    } as unknown as TelegramApiClient

    const backendClientMock = {
      verifyTelegramLink: vi.fn().mockResolvedValue({ userId: 'u-1', userName: 'Andrés' }),
      getUserByTelegramChat: vi.fn().mockResolvedValue({ userId: 'u-1', userName: 'Andrés' }),
      getCatalogContext: vi.fn().mockResolvedValue({ categories: [] }),
      createTicketFromTelegram: vi.fn().mockResolvedValue({
        id: 'ticket-99',
        ticketNumber: 42,
        title: sampleExtraction.title,
        problemSummary: sampleExtraction.problemSummary,
        resolutionSummary: sampleExtraction.resolutionSummary,
        priority: 'medium',
        status: 'draft',
        durationMinutes: 15,
        occurredAt: '2026-12-21T14:30:00.000Z',
        category: { name: 'Impresoras' },
        subtype: { name: 'Atasco de papel' },
        headquarter: { name: 'Sede Norte' },
        location: { area: 'Facturación' },
      }),
      applyTelegramAction: vi.fn().mockResolvedValue({
        action: 'confirm_resolved',
        ticket: { ticketNumber: 42, status: 'resolved' },
      }),
    } as unknown as BackendSupportClient

    const bot = new TelegramBotService(manager, orchestrator, telegramApiMock, backendClientMock)

    // 1. /vincular 123456
    await bot.handleUpdate({
      update_id: 10,
      message: {
        message_id: 1,
        chat: { id: 777, type: 'private' },
        from: { id: 777, username: 'andres_ti', first_name: 'Andrés' },
        text: '/vincular 123456',
      },
    })
    expect(backendClientMock.verifyTelegramLink).toHaveBeenCalledWith(
      expect.objectContaining({ code: '123456', telegramChatId: '777' })
    )

    // 2. Voice note
    const telegramMessageUnix = Math.floor(Date.parse('2026-12-21T14:30:00.000Z') / 1000)
    const analyzeVoiceSpy = vi.spyOn(orchestrator, 'analyzeVoice')
    await bot.handleUpdate({
      update_id: 11,
      message: {
        message_id: 2,
        date: telegramMessageUnix,
        chat: { id: 777, type: 'private' },
        from: { id: 777, first_name: 'Andrés' },
        voice: { file_id: 'f-voice-1', mime_type: 'audio/ogg', duration: 12 },
      },
    })
    expect(analyzeVoiceSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceTime: '2026-12-21T14:30:00.000Z',
      }),
      expect.any(Object)
    )
    expect(backendClientMock.createTicketFromTelegram).toHaveBeenCalledWith(
      expect.objectContaining({
        telegramChatId: '777',
        messageSentAt: '2026-12-21T14:30:00.000Z',
        source: 'telegram_voice',
        status: 'draft',
      })
    )
    expect(telegramApiMock.sendMessage).toHaveBeenLastCalledWith(
      'tg-token',
      '777',
      expect.stringContaining('Fecha soporte:'),
      expect.objectContaining({
        inline_keyboard: expect.any(Array),
      })
    )

    // 3. Inline callback confirmation
    await bot.handleUpdate({
      update_id: 12,
      callback_query: {
        id: 'cb-1',
        from: { id: 777 },
        data: 'tk:confirm_resolved:ticket-99',
        message: {
          message_id: 90,
          chat: { id: 777, type: 'private' },
          text: 'Borrador #42',
        },
      },
    })
    expect(backendClientMock.applyTelegramAction).toHaveBeenCalledWith('ticket-99', {
      telegramChatId: '777',
      action: 'confirm_resolved',
    })
    expect(telegramApiMock.answerCallbackQuery).toHaveBeenCalled()
  })

  it('injects reference timestamp and occurredAt extraction rules into prompts', () => {
    const refIso = '2026-12-21T18:15:00.000Z'
    const voicePrompt = buildVoiceExtractionPrompt(undefined, refIso)
    expect(voicePrompt).toContain('FECHA Y HORA DE ENVÍO DEL MENSAJE')
    expect(voicePrompt).toContain('2026-12-21T13:15:00-05:00')
    expect(voicePrompt).toContain('occurredAt')

    const textPrompt = buildTextExtractionPrompt('Atendí ayer a las 3 pm', undefined, refIso)
    expect(textPrompt).toContain('FECHA Y HORA DE ENVÍO DEL MENSAJE')
    expect(textPrompt).toContain('2026-12-21T13:15:00-05:00')
    expect(textPrompt).toContain('occurredAt = null')
  })
})
