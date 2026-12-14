import env from '#start/env'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import { timingSafeEqual } from 'node:crypto'

function safeEqual(left: string, right: string) {
  const leftBuf = Buffer.from(left)
  const rightBuf = Buffer.from(right)

  if (leftBuf.length !== rightBuf.length) {
    return false
  }

  return timingSafeEqual(leftBuf, rightBuf)
}

export default class ServiceTokenMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    const expectedSecret = process.env.AI_SERVICE_SECRET || env.get('AI_SERVICE_SECRET')

    if (!expectedSecret) {
      return ctx.response.serviceUnavailable({
        message: 'AI_SERVICE_SECRET is not configured on backend',
      })
    }

    const provided = ctx.request.header('x-service-token')

    if (!provided || !safeEqual(provided, expectedSecret)) {
      return ctx.response.unauthorized({
        message: 'Invalid service token',
      })
    }

    return next()
  }
}
