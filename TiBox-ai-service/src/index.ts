import 'dotenv/config'
import { AiOrchestrator } from './ai/orchestrator.js'
import { createApp } from './app.js'
import { SettingsManager } from './config/settings.js'
import { TelegramBotService } from './telegram/telegram_bot_service.js'

async function main() {
  const settingsManager = new SettingsManager()
  await settingsManager.load()

  const orchestrator = new AiOrchestrator()
  const telegramBot = new TelegramBotService(settingsManager, orchestrator)

  const app = createApp({
    settingsManager,
    orchestrator,
    telegramBot,
  })

  const port = Number(process.env.PORT || 4100)
  const host = process.env.HOST || '0.0.0.0'

  const server = app.listen(port, host, () => {
    console.log(`[TiBox-ai-service] Escuchando en http://${host}:${port}`)
    void telegramBot.start().catch((error) => {
      console.error('[TiBox-ai-service] Error iniciando bot de Telegram:', error)
    })
  })

  const shutdown = async () => {
    console.log('[TiBox-ai-service] Cerrando servicio...')
    await telegramBot.stop()
    server.close(() => process.exit(0))
  }

  process.on('SIGINT', () => void shutdown())
  process.on('SIGTERM', () => void shutdown())
}

void main()
