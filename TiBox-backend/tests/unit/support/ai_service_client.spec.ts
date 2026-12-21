import AiServiceClient, { AiServiceUnavailableError } from '#services/support/ai_service_client'
import { test } from '@japa/runner'

test.group('AiServiceClient error mapping', () => {
  test('never forwards upstream 401/403/404 as user auth errors', async ({ assert }) => {
    const previousUrl = process.env.AI_SERVICE_URL
    const previousSecret = process.env.AI_SERVICE_SECRET
    const previousFetch = globalThis.fetch

    process.env.AI_SERVICE_URL = 'http://127.0.0.1:4100'
    process.env.AI_SERVICE_SECRET = 'wrong-secret'

    try {
      const client = new AiServiceClient()

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ message: 'Token de servicio inválido' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch

      try {
        await client.getConfig()
        assert.fail('Expected AiServiceUnavailableError for 401')
      } catch (error) {
        assert.instanceOf(error, AiServiceUnavailableError)
        const err = error as AiServiceUnavailableError
        assert.equal(err.status, 502)
        assert.include(err.message, 'AI_SERVICE_SECRET')
      }

      globalThis.fetch = (async () =>
        new Response(JSON.stringify({ message: 'Not Found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        })) as typeof fetch

      try {
        await client.getConfig()
        assert.fail('Expected AiServiceUnavailableError for 404')
      } catch (error) {
        assert.instanceOf(error, AiServiceUnavailableError)
        const err = error as AiServiceUnavailableError
        assert.equal(err.status, 502)
        assert.include(err.message, 'AI_SERVICE_URL')
      }
    } finally {
      globalThis.fetch = previousFetch
      if (previousUrl === undefined) delete process.env.AI_SERVICE_URL
      else process.env.AI_SERVICE_URL = previousUrl
      if (previousSecret === undefined) delete process.env.AI_SERVICE_SECRET
      else process.env.AI_SERVICE_SECRET = previousSecret
    }
  })
})
