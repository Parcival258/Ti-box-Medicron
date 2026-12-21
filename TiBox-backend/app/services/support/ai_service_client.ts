import env from '#start/env'

export class AiServiceUnavailableError extends Error {
  constructor(
    message = 'El microservicio de IA (TiBox-ai-service) no está disponible en este momento.',
    public status = 503,
    public details?: unknown
  ) {
    super(message)
  }
}

export type AiExtractedTicketPayload = {
  categorySlug: string | null
  confidence: number
  durationMinutes: number | null
  occurredAt?: string | null
  equipmentHint: string | null
  headquarterName: string | null
  locationHint: string | null
  priority: 'low' | 'medium' | 'high' | 'critical'
  problemSummary: string
  requesterName: string | null
  resolutionSummary: string | null
  subtypeSlug: string | null
  suggestedStatus: 'resolved' | 'in_progress' | 'open'
  title: string
  transcript: string
}

export type AiAnalyzeResponse = {
  extracted: AiExtractedTicketPayload
  fallbackReason?: string | null
  fallbackUsed: boolean
  latencyMs: number
  providerUsed: string
  transcript: string
}

export type AiCatalogContext = {
  categories: Array<{
    id: string
    name: string
    slug: string
    subtypes: Array<{
      defaultPriority: string
      id: string
      name: string
      slug: string
    }>
  }>
  equipment: Array<{
    assetTag: string | null
    brand: string | null
    currentResponsibleId: string | null
    headquarterId: string | null
    id: string
    internalCode: string
    locationId: string | null
    model: string | null
    type: string
  }>
  headquarters: Array<{
    id: string
    name: string
  }>
  locations: Array<{
    area: string | null
    floor: string | null
    headquarterId: string
    id: string
    office: string | null
  }>
  users: Array<{
    department: string | null
    id: string
    name: string
  }>
}

export default class AiServiceClient {
  private get baseUrl() {
    const raw = env.get('AI_SERVICE_URL') || process.env.AI_SERVICE_URL
    return raw ? raw.replace(/\/$/, '') : null
  }

  private get secret() {
    return env.get('AI_SERVICE_SECRET') || process.env.AI_SERVICE_SECRET || ''
  }

  isConfigured() {
    return Boolean(this.baseUrl)
  }

  async health() {
    if (!this.baseUrl) {
      return {
        configured: false,
        reachable: false,
        message: 'AI_SERVICE_URL no está configurada en TiBox-backend.',
      }
    }

    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        signal: AbortSignal.timeout(4000),
      })

      if (!response.ok) {
        return {
          configured: true,
          reachable: false,
          message: `El microservicio respondió con HTTP ${response.status}`,
        }
      }

      const data = (await response.json()) as Record<string, unknown>
      return {
        configured: true,
        reachable: true,
        ...data,
      }
    } catch (error) {
      return {
        configured: true,
        reachable: false,
        message: error instanceof Error ? error.message : 'No se pudo conectar al microservicio IA',
      }
    }
  }

  async getConfig() {
    return this.requestJson<Record<string, unknown>>('/config', { method: 'GET' }, 8000)
  }

  async updateConfig(payload: Record<string, unknown>) {
    return this.requestJson<Record<string, unknown>>(
      '/config',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      15000
    )
  }

  async testConnection(target: string) {
    return this.requestJson<Record<string, unknown>>(
      '/config/test',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      },
      25000
    )
  }

  async analyzeVoice(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    context: AiCatalogContext,
    referenceTime?: string | null
  ) {
    const url = this.requireBaseUrl()
    const formData = new FormData()
    const blob = new Blob([new Uint8Array(buffer)], {
      type: mimeType || 'audio/webm',
    })

    formData.append('audio', blob, fileName || 'voice-note.webm')
    formData.append('context', JSON.stringify(context))
    if (referenceTime) {
      formData.append('referenceTime', referenceTime)
    }

    return this.performFetch<AiAnalyzeResponse>(
      `${url}/analyze/voice`,
      {
        method: 'POST',
        headers: this.authHeaders(),
        body: formData,
      },
      90000
    )
  }

  async analyzeText(text: string, context: AiCatalogContext, referenceTime?: string | null) {
    return this.requestJson<AiAnalyzeResponse>(
      '/analyze/text',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          context,
          ...(referenceTime ? { referenceTime } : {}),
        }),
      },
      60000
    )
  }

  async generateExecutiveSummary(reportPayload: Record<string, unknown>) {
    return this.requestJson<{
      providerUsed: string
      summary: string
    }>(
      '/reports/executive-summary',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reportPayload),
      },
      45000
    )
  }

  private requireBaseUrl() {
    if (!this.baseUrl) {
      throw new AiServiceUnavailableError(
        'AI_SERVICE_URL no está configurada. Inicia TiBox-ai-service y configura AI_SERVICE_URL en el backend.',
        503
      )
    }

    return this.baseUrl
  }

  private authHeaders(): Record<string, string> {
    return this.secret ? { 'X-Service-Token': this.secret } : {}
  }

  private requestJson<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
    const url = this.requireBaseUrl()
    return this.performFetch<T>(
      `${url}${path}`,
      {
        ...init,
        headers: {
          ...this.authHeaders(),
          ...(init.headers as Record<string, string> | undefined),
        },
      },
      timeoutMs
    )
  }

  private async performFetch<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T> {
    let response: Response

    try {
      response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      })
    } catch (error) {
      throw new AiServiceUnavailableError(
        `No fue posible comunicarse con TiBox-ai-service: ${error instanceof Error ? error.message : 'Error de red'}`,
        503
      )
    }

    const rawText = await response.text()
    let body: unknown = null

    try {
      body = rawText ? JSON.parse(rawText) : null
    } catch {
      body = rawText
    }

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new AiServiceUnavailableError(
          'Token interno rechazado por TiBox-ai-service. Verifica que AI_SERVICE_SECRET coincida en TiBox-backend y TiBox-ai-service.',
          502,
          body
        )
      }

      if (response.status === 404) {
        throw new AiServiceUnavailableError(
          'Ruta no encontrada en TiBox-ai-service. Verifica que AI_SERVICE_URL apunte al microservicio correcto.',
          502,
          body
        )
      }

      const message =
        body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
          ? body.message
          : `TiBox-ai-service respondió con HTTP ${response.status}`

      const mappedStatus = response.status === 400 || response.status === 422 ? response.status : 502
      throw new AiServiceUnavailableError(message, mappedStatus, body)
    }

    return body as T
  }
}
