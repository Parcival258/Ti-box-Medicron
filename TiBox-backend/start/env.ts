/*
|--------------------------------------------------------------------------
| Environment variables service
|--------------------------------------------------------------------------
|
| The `Env.create` method creates an instance of the Env service. The
| service validates the environment variables and also cast values
| to JavaScript data types.
|
*/

import { Env } from '@adonisjs/core/env'

export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),
  SESSION_COOKIE_SAME_SITE: Env.schema.enum.optional(['lax', 'none', 'strict'] as const),
  SESSION_COOKIE_SECURE: Env.schema.boolean.optional(),

  // Database
  DB_CONNECTION: Env.schema.enum(['pg', 'sqlite'] as const),
  PG_HOST: Env.schema.string({ format: 'host' }),
  PG_PORT: Env.schema.number(),
  PG_USER: Env.schema.string(),
  PG_PASSWORD: Env.schema.string.optional(),
  PG_DB_NAME: Env.schema.string(),

  // CORS
  CORS_ORIGIN: Env.schema.string.optional(),

  // Attachment storage
  ATTACHMENT_DISK: Env.schema.enum(['local'] as const),
  UPLOADS_PATH: Env.schema.string(),

  /*
  |----------------------------------------------------------
  | Variables for configuring the limiter package
  |----------------------------------------------------------
  */
  LIMITER_STORE: Env.schema.enum(['database', 'memory'] as const),

  // Microservicio IA / Voz / Telegram (opcional)
  AI_SERVICE_URL: Env.schema.string.optional(),
  AI_SERVICE_SECRET: Env.schema.string.optional(),
})
