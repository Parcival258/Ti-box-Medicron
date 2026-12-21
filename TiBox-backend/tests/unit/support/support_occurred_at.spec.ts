import type SupportTicket from '#models/support_ticket'
import AiServiceClient from '#services/support/ai_service_client'
import { effectiveMinutes } from '#services/support/support_report_service'
import {
  parseSupportDateTime,
  resolveAiOccurredAt,
} from '#services/support/support_ticket_service'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

test.group('Support occurredAt date/time handling', () => {
  test('parseSupportDateTime handles offsets, local naive datetimes, date-only fallback and invalid values', ({
    assert,
  }) => {
    const withOffset = parseSupportDateTime('2026-12-20T09:30:00-05:00')
    assert.isNotNull(withOffset)
    assert.equal(withOffset!.toUTC().toISO(), '2026-12-20T14:30:00.000Z')

    const naiveLocal = parseSupportDateTime('2026-12-20T09:30')
    assert.isNotNull(naiveLocal)
    assert.equal(naiveLocal!.toUTC().toISO(), '2026-12-20T14:30:00.000Z')

    const fallbackRef = DateTime.fromISO('2026-12-21T16:45:10-05:00')
    const dateOnly = parseSupportDateTime('2026-12-20', { fallbackForDateOnly: fallbackRef })
    assert.isNotNull(dateOnly)
    assert.equal(dateOnly!.setZone('America/Bogota').toFormat('yyyy-MM-dd HH:mm'), '2026-12-20 16:45')

    assert.isNull(parseSupportDateTime('not-a-date'))
    assert.isNull(parseSupportDateTime('1999-01-01'))
    assert.isNull(parseSupportDateTime('   '))
    assert.isNull(parseSupportDateTime(null))
  })

  test('resolveAiOccurredAt enforces precedence: explicit > extracted > messageSentAt > now', ({
    assert,
  }) => {
    const now = DateTime.fromISO('2026-12-21T20:00:00-05:00')
    const sentAt = '2026-12-19T11:45:00-05:00'
    const extracted = '2026-12-20T09:30:00-05:00'
    const explicit = '2026-12-18T08:15:00-05:00'

    assert.equal(
      resolveAiOccurredAt({
        explicitOccurredAt: explicit,
        extractedOccurredAt: extracted,
        messageSentAt: sentAt,
        now,
      })
        .toUTC()
        .toISO(),
      DateTime.fromISO(explicit).toUTC().toISO()
    )

    assert.equal(
      resolveAiOccurredAt({
        explicitOccurredAt: null,
        extractedOccurredAt: extracted,
        messageSentAt: sentAt,
        now,
      })
        .toUTC()
        .toISO(),
      DateTime.fromISO(extracted).toUTC().toISO()
    )

    assert.equal(
      resolveAiOccurredAt({
        explicitOccurredAt: null,
        extractedOccurredAt: null,
        messageSentAt: sentAt,
        now,
      })
        .toUTC()
        .toISO(),
      DateTime.fromISO(sentAt).toUTC().toISO()
    )

    assert.equal(
      resolveAiOccurredAt({
        explicitOccurredAt: null,
        extractedOccurredAt: 'invalid-date',
        messageSentAt: sentAt,
        now,
      })
        .toUTC()
        .toISO(),
      DateTime.fromISO(sentAt).toUTC().toISO()
    )

    assert.equal(
      resolveAiOccurredAt({
        explicitOccurredAt: null,
        extractedOccurredAt: null,
        messageSentAt: null,
        now,
      })
        .toUTC()
        .toISO(),
      now.toUTC().toISO()
    )
  })

  test('effectiveMinutes guards backdated tickets without explicit durationMinutes', ({ assert }) => {
    const backdatedNoDuration = {
      durationMinutes: null,
      status: 'resolved',
      occurredAt: DateTime.fromISO('2026-12-19T09:00:00-05:00'),
      createdAt: DateTime.fromISO('2026-12-21T10:00:00-05:00'),
      resolvedAt: DateTime.fromISO('2026-12-21T10:01:00-05:00'),
    } as SupportTicket
    assert.isNull(effectiveMinutes(backdatedNoDuration))

    const backdatedWithDuration = {
      ...backdatedNoDuration,
      durationMinutes: 25,
    } as SupportTicket
    assert.equal(effectiveMinutes(backdatedWithDuration), 25)

    const realtimeResolved = {
      durationMinutes: null,
      status: 'resolved',
      occurredAt: DateTime.fromISO('2026-12-21T10:00:00-05:00'),
      createdAt: DateTime.fromISO('2026-12-21T10:00:00-05:00'),
      resolvedAt: DateTime.fromISO('2026-12-21T10:18:00-05:00'),
    } as SupportTicket
    assert.equal(effectiveMinutes(realtimeResolved), 18)
  })

  test('AiServiceClient forwards referenceTime in analyzeText and analyzeVoice', async ({
    assert,
  }) => {
    const previousUrl = process.env.AI_SERVICE_URL
    const previousSecret = process.env.AI_SERVICE_SECRET
    const previousFetch = globalThis.fetch

    process.env.AI_SERVICE_URL = 'http://127.0.0.1:4100'
    process.env.AI_SERVICE_SECRET = 'test-secret'

    const emptyContext = {
      categories: [],
      equipment: [],
      headquarters: [],
      locations: [],
      users: [],
    }
    const referenceTime = '2026-12-21T13:15:00-05:00'

    try {
      const client = new AiServiceClient()
      let capturedTextBody: Record<string, unknown> | null = null
      let capturedVoiceForm: FormData | null = null

      globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
        const url = String(input)
        if (url.endsWith('/analyze/text')) {
          capturedTextBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
        } else if (url.endsWith('/analyze/voice')) {
          capturedVoiceForm = init?.body as FormData
        }

        return new Response(
          JSON.stringify({
            transcript: 'ok',
            providerUsed: 'gemini:test',
            fallbackUsed: false,
            latencyMs: 10,
            extracted: {
              transcript: 'ok',
              title: 'Caso test',
              problemSummary: 'Problema',
              resolutionSummary: null,
              categorySlug: null,
              subtypeSlug: null,
              priority: 'medium',
              suggestedStatus: 'resolved',
              durationMinutes: null,
              occurredAt: null,
              headquarterName: null,
              locationHint: null,
              equipmentHint: null,
              requesterName: null,
              confidence: 0.9,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }) as typeof fetch

      await client.analyzeText('Soporte realizado ayer a las 9 am', emptyContext, referenceTime)
      assert.equal(capturedTextBody!['referenceTime'], referenceTime)

      await client.analyzeVoice(
        Buffer.from('audio-bytes'),
        'nota.webm',
        'audio/webm',
        emptyContext,
        referenceTime
      )
      assert.equal(capturedVoiceForm!.get('referenceTime'), referenceTime)
    } finally {
      globalThis.fetch = previousFetch
      if (previousUrl === undefined) delete process.env.AI_SERVICE_URL
      else process.env.AI_SERVICE_URL = previousUrl
      if (previousSecret === undefined) delete process.env.AI_SERVICE_SECRET
      else process.env.AI_SERVICE_SECRET = previousSecret
    }
  })
})
