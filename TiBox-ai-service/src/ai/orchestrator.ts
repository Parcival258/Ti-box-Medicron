import type { ServiceSettings } from '../config/settings.js'
import { GeminiProvider } from './gemini_provider.js'
import { LocalProvider } from './local_provider.js'
import type { AnalyzeResult, CatalogContext, TicketExtraction } from './schema.js'

export class AiOrchestrator {
  constructor(
    private readonly geminiProvider = new GeminiProvider(),
    private readonly localProvider = new LocalProvider()
  ) {}

  async analyzeVoice(
    input: {
      audioBuffer: Buffer
      context?: CatalogContext
      fileName: string
      mimeType: string
      referenceTime?: string
    },
    settings: ServiceSettings
  ): Promise<AnalyzeResult> {
    return this.executeWithMode(
      settings,
      (provider) =>
        provider === 'gemini'
          ? this.geminiProvider.analyzeVoice(
              input.audioBuffer,
              input.mimeType,
              input.fileName,
              input.context,
              settings.gemini,
              input.referenceTime
            )
          : this.localProvider.analyzeVoice(
              input.audioBuffer,
              input.mimeType,
              input.fileName,
              input.context,
              settings.local,
              input.referenceTime
            )
    )
  }

  async analyzeText(
    input: {
      context?: CatalogContext
      referenceTime?: string
      text: string
    },
    settings: ServiceSettings
  ): Promise<AnalyzeResult> {
    return this.executeWithMode(
      settings,
      (provider) =>
        provider === 'gemini'
          ? this.geminiProvider.analyzeText(
              input.text,
              input.context,
              settings.gemini,
              input.referenceTime
            )
          : this.localProvider.analyzeText(
              input.text,
              input.context,
              settings.local,
              input.referenceTime
            )
    )
  }

  async generateExecutiveSummary(
    reportPayload: Record<string, unknown>,
    settings: ServiceSettings
  ): Promise<{ providerUsed: string; summary: string }> {
    const order = this.providerOrder(settings)

    for (const provider of order) {
      try {
        const summary =
          provider === 'gemini'
            ? await this.geminiProvider.generateExecutiveSummary(reportPayload, settings.gemini)
            : await this.localProvider.generateExecutiveSummary(reportPayload, settings.local)

        return {
          providerUsed:
            provider === 'gemini'
              ? `gemini:${settings.gemini.model}`
              : `local:${settings.local.ollamaModel}`,
          summary,
        }
      } catch {
        // Fallback to next provider or deterministic summary
      }
    }

    const deterministic =
      typeof reportPayload.deterministicSummary === 'string' &&
      reportPayload.deterministicSummary.trim().length > 0
        ? reportPayload.deterministicSummary
        : 'Resumen ejecutivo generado a partir de las métricas consolidadas del periodo.'

    return {
      providerUsed: 'deterministic',
      summary: deterministic,
    }
  }

  private providerOrder(settings: ServiceSettings): Array<'gemini' | 'local'> {
    if (settings.aiMode === 'gemini') return ['gemini']
    if (settings.aiMode === 'local') return ['local']
    return settings.primaryProvider === 'local' ? ['local', 'gemini'] : ['gemini', 'local']
  }

  private async executeWithMode(
    settings: ServiceSettings,
    runner: (provider: 'gemini' | 'local') => Promise<TicketExtraction>
  ): Promise<AnalyzeResult> {
    const startedAt = Date.now()
    const order = this.providerOrder(settings)
    const errors: string[] = []

    for (let idx = 0; idx < order.length; idx += 1) {
      const provider = order[idx]
      try {
        const extracted = await runner(provider)
        const providerUsed =
          provider === 'gemini'
            ? `gemini:${settings.gemini.model}`
            : `local:${settings.local.whisperModel}+${settings.local.ollamaModel}`

        return {
          transcript: extracted.transcript,
          extracted,
          providerUsed,
          fallbackUsed: idx > 0,
          fallbackReason: idx > 0 ? errors.join(' | ') : null,
          latencyMs: Date.now() - startedAt,
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        errors.push(`${provider}: ${message}`)
      }
    }

    throw new Error(`No se pudo procesar la nota con el motor de IA (${errors.join(' | ')})`)
  }
}
