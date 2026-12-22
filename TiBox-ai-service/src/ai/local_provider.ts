import { extractJsonObject } from './gemini_provider.js'
import {
  buildExecutiveSummaryPrompt,
  buildTextExtractionPrompt,
  buildVoiceExtractionPrompt,
} from './prompt.js'
import {
  TicketExtractionZodSchema,
  ticketExtractionJsonSchema,
  type CatalogContext,
  type TicketExtraction,
} from './schema.js'

export type LocalSettings = {
  ollamaModel: string
  ollamaUrl: string
  timeoutMs: number
  whisperLanguage: string
  whisperModel: string
  whisperUrl: string
}

export class LocalProvider {
  async transcribeWithWhisper(
    audioBuffer: Buffer,
    mimeType: string,
    fileName: string,
    settings: LocalSettings
  ): Promise<string> {
    const baseUrl = settings.whisperUrl.replace(/\/$/, '')
    const formData = new FormData()
    const blob = new Blob([new Uint8Array(audioBuffer)], {
      type: mimeType || 'audio/webm',
    })

    formData.append('file', blob, fileName || 'voice-note.webm')
    formData.append('model', settings.whisperModel)
    formData.append('language', settings.whisperLanguage || 'es')
    formData.append('response_format', 'json')

    const response = await fetch(`${baseUrl}/v1/audio/transcriptions`, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(settings.timeoutMs),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(`Whisper local respondió HTTP ${response.status}: ${errorText || 'sin detalle'}`)
    }

    const body = (await response.json()) as { text?: string }
    const transcript = body.text?.trim()
    if (!transcript) {
      throw new Error('Whisper local devolvió una transcripción vacía.')
    }

    return transcript
  }

  async extractWithOllama(
    transcriptOrText: string,
    context: CatalogContext | undefined,
    settings: LocalSettings,
    fromVoiceTranscript = false,
    referenceTime?: string
  ): Promise<TicketExtraction> {
    const baseUrl = settings.ollamaUrl.replace(/\/$/, '')
    const systemInstruction = fromVoiceTranscript
      ? buildVoiceExtractionPrompt(context, referenceTime)
      : buildTextExtractionPrompt(transcriptOrText, context, referenceTime)

    const userContent = fromVoiceTranscript
      ? `TRANSCRIPCIÓN DEL AUDIO:\n${transcriptOrText}`
      : 'Extrae el JSON estructurado del relato anterior.'

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.ollamaModel,
        stream: false,
        format: ticketExtractionJsonSchema,
        options: {
          temperature: 0.1,
        },
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: userContent },
        ],
      }),
      signal: AbortSignal.timeout(settings.timeoutMs),
    })

    if (!response.ok) {
      const errorText = await response.text().catch(() => '')
      throw new Error(`Ollama local respondió HTTP ${response.status}: ${errorText || 'sin detalle'}`)
    }

    const body = (await response.json()) as { message?: { content?: string }; response?: string }
    const content = body.message?.content ?? body.response ?? ''
    if (!content.trim()) {
      throw new Error('Ollama local devolvió una respuesta vacía.')
    }

    const parsed = extractJsonObject(content) as Record<string, unknown>
    if (!parsed.transcript) {
      parsed.transcript = transcriptOrText
    }

    return TicketExtractionZodSchema.parse(parsed)
  }

  async analyzeVoice(
    audioBuffer: Buffer,
    mimeType: string,
    fileName: string,
    context: CatalogContext | undefined,
    settings: LocalSettings,
    referenceTime?: string
  ): Promise<TicketExtraction> {
    const transcript = await this.transcribeWithWhisper(audioBuffer, mimeType, fileName, settings)
    const extracted = await this.extractWithOllama(
      transcript,
      context,
      settings,
      true,
      referenceTime
    )
    return {
      ...extracted,
      transcript: extracted.transcript || transcript,
    }
  }

  async analyzeText(
    text: string,
    context: CatalogContext | undefined,
    settings: LocalSettings,
    referenceTime?: string
  ): Promise<TicketExtraction> {
    return this.extractWithOllama(text, context, settings, false, referenceTime)
  }

  async generateExecutiveSummary(
    reportPayload: Record<string, unknown>,
    settings: LocalSettings
  ): Promise<string> {
    const baseUrl = settings.ollamaUrl.replace(/\/$/, '')
    const prompt = buildExecutiveSummaryPrompt(reportPayload)

    const response = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: settings.ollamaModel,
        stream: false,
        options: { temperature: 0.2 },
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(settings.timeoutMs),
    })

    if (!response.ok) {
      throw new Error(`Ollama respondió HTTP ${response.status}`)
    }

    const body = (await response.json()) as { message?: { content?: string } }
    const content = body.message?.content?.trim()
    if (!content) {
      throw new Error('Ollama no devolvió texto de resumen.')
    }

    return content
  }

  async testWhisper(settings: LocalSettings): Promise<{ details: string; ok: boolean; url: string }> {
    const baseUrl = settings.whisperUrl.replace(/\/$/, '')
    for (const path of ['/health', '/v1/models', '/']) {
      try {
        const res = await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(5000) })
        if (res.ok) {
          return {
            ok: true,
            url: baseUrl,
            details: `Whisper local accesible en ${baseUrl} (${path} HTTP ${res.status})`,
          }
        }
      } catch {
        // try next health endpoint
      }
    }

    return {
      ok: false,
      url: baseUrl,
      details: `No se pudo conectar con Whisper local en ${baseUrl}`,
    }
  }

  async testOllama(settings: LocalSettings): Promise<{
    availableModels?: string[]
    details: string
    model: string
    ok: boolean
    url: string
  }> {
    const baseUrl = settings.ollamaUrl.replace(/\/$/, '')
    try {
      const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(5000) })
      if (!res.ok) {
        return {
          ok: false,
          url: baseUrl,
          model: settings.ollamaModel,
          details: `Ollama respondió HTTP ${res.status}`,
        }
      }

      const data = (await res.json()) as { models?: Array<{ name: string }> }
      const models = (data.models ?? []).map((m) => m.name)
      const hasModel = models.some(
        (m) => m === settings.ollamaModel || m.startsWith(`${settings.ollamaModel}:`)
      )

      return {
        ok: hasModel,
        url: baseUrl,
        model: settings.ollamaModel,
        availableModels: models,
        details: hasModel
          ? `Ollama conectado y modelo "${settings.ollamaModel}" disponible`
          : `Ollama conectado, pero el modelo "${settings.ollamaModel}" no está descargado (${models.join(', ') || 'sin modelos'})`,
      }
    } catch (error) {
      return {
        ok: false,
        url: baseUrl,
        model: settings.ollamaModel,
        details: `No se pudo conectar con Ollama en ${baseUrl}: ${error instanceof Error ? error.message : 'error'}`,
      }
    }
  }
}
