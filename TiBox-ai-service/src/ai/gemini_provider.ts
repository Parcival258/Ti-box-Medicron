import { GoogleGenAI } from '@google/genai'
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

export type SupportedAudioMimeType =
  | 'audio/wav'
  | 'audio/mp3'
  | 'audio/aiff'
  | 'audio/aac'
  | 'audio/ogg'
  | 'audio/flac'
  | 'audio/mpeg'
  | 'audio/m4a'
  | 'audio/l16'
  | 'audio/opus'
  | 'audio/alaw'
  | 'audio/mulaw'
  | 'audio/webm'

export type GeminiSettings = {
  apiKey: string | null
  model: string
  timeoutMs: number
}

const SUPPORTED_AUDIO_MIMES = new Set<string>([
  'audio/wav',
  'audio/mp3',
  'audio/aiff',
  'audio/aac',
  'audio/ogg',
  'audio/flac',
  'audio/mpeg',
  'audio/m4a',
  'audio/l16',
  'audio/opus',
  'audio/alaw',
  'audio/mulaw',
  'audio/webm',
])

export function normalizeAudioMimeType(
  mimeType: string | undefined,
  fileName?: string
): SupportedAudioMimeType {
  const base = (mimeType ?? '').split(';')[0].trim().toLowerCase()
  if (base === 'audio/oga') return 'audio/ogg'
  if (base === 'video/webm') return 'audio/webm'
  if (base === 'audio/mp4' || base === 'audio/x-m4a') return 'audio/m4a'
  if (SUPPORTED_AUDIO_MIMES.has(base)) {
    return base as SupportedAudioMimeType
  }

  const ext = (fileName ?? '').split('.').pop()?.toLowerCase()
  if (ext === 'ogg' || ext === 'oga') return 'audio/ogg'
  if (ext === 'mp3') return 'audio/mp3'
  if (ext === 'wav') return 'audio/wav'
  if (ext === 'm4a' || ext === 'mp4') return 'audio/m4a'
  if (ext === 'flac') return 'audio/flac'
  if (ext === 'aac') return 'audio/aac'

  return 'audio/webm'
}

export function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1))
    }
    throw new Error('La respuesta del modelo no contiene JSON válido.')
  }
}

export class GeminiProvider {
  constructor(
    private readonly createClient = (apiKey: string) => new GoogleGenAI({ apiKey })
  ) {}

  async analyzeVoice(
    audioBuffer: Buffer,
    mimeType: string,
    fileName: string,
    context: CatalogContext | undefined,
    settings: GeminiSettings,
    referenceTime?: string
  ): Promise<TicketExtraction> {
    if (!settings.apiKey) {
      throw new Error('GEMINI_API_KEY no está configurada.')
    }

    const client = this.createClient(settings.apiKey)
    const normalizedMime = normalizeAudioMimeType(mimeType, fileName)
    const prompt = buildVoiceExtractionPrompt(context, referenceTime)

    const interaction = await client.interactions.create(
      {
        model: settings.model,
        store: false,
        input: [
          { type: 'text', text: prompt },
          {
            type: 'audio',
            data: audioBuffer.toString('base64'),
            mime_type: normalizedMime,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ticketExtractionJsonSchema as unknown as Record<string, unknown>,
        },
      },
      { timeout: settings.timeoutMs }
    )

    const output = interaction.output_text
    if (!output) {
      throw new Error('Gemini no devolvió texto de salida.')
    }

    return TicketExtractionZodSchema.parse(extractJsonObject(output))
  }

  async analyzeText(
    text: string,
    context: CatalogContext | undefined,
    settings: GeminiSettings,
    referenceTime?: string
  ): Promise<TicketExtraction> {
    if (!settings.apiKey) {
      throw new Error('GEMINI_API_KEY no está configurada.')
    }

    const client = this.createClient(settings.apiKey)
    const prompt = buildTextExtractionPrompt(text, context, referenceTime)

    const interaction = await client.interactions.create(
      {
        model: settings.model,
        store: false,
        input: prompt,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ticketExtractionJsonSchema as unknown as Record<string, unknown>,
        },
      },
      { timeout: settings.timeoutMs }
    )

    const output = interaction.output_text
    if (!output) {
      throw new Error('Gemini no devolvió texto de salida.')
    }

    return TicketExtractionZodSchema.parse(extractJsonObject(output))
  }

  async generateExecutiveSummary(
    reportPayload: Record<string, unknown>,
    settings: GeminiSettings
  ): Promise<string> {
    if (!settings.apiKey) {
      throw new Error('GEMINI_API_KEY no está configurada.')
    }

    const client = this.createClient(settings.apiKey)
    const prompt = buildExecutiveSummaryPrompt(reportPayload)

    const interaction = await client.interactions.create(
      {
        model: settings.model,
        store: false,
        input: prompt,
      },
      { timeout: settings.timeoutMs }
    )

    const output = interaction.output_text?.trim()
    if (!output) {
      throw new Error('Gemini no generó resumen ejecutivo.')
    }

    return output
  }

  async testConnection(settings: GeminiSettings): Promise<{
    details?: string
    model: string
    ok: boolean
  }> {
    if (!settings.apiKey) {
      return {
        ok: false,
        model: settings.model,
        details: 'No hay clave GEMINI_API_KEY configurada.',
      }
    }

    try {
      const client = this.createClient(settings.apiKey)
      const interaction = await client.interactions.create(
        {
          model: settings.model,
          store: false,
          input: 'Responde únicamente con: OK',
        },
        { timeout: Math.min(settings.timeoutMs, 15000) }
      )

      return {
        ok: Boolean(interaction.output_text),
        model: settings.model,
        details: `Conectado correctamente (${interaction.output_text?.trim() || 'OK'})`,
      }
    } catch (error) {
      return {
        ok: false,
        model: settings.model,
        details: error instanceof Error ? error.message : 'Error conectando con Gemini API',
      }
    }
  }
}
