import Equipment from '#models/equipment'
import Headquarter from '#models/headquarter'
import Location from '#models/location'
import Permission from '#models/permission'
import Role from '#models/role'
import SupportCategory from '#models/support_category'
import SupportSubtype from '#models/support_subtype'
import SupportTicket from '#models/support_ticket'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'
import { DateTime } from 'luxon'

const uniqueSuffix = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

async function createActor(permissionSlugs: string[]) {
  const suffix = uniqueSuffix()
  const role = await Role.create({
    name: `Support actor ${suffix}`,
    slug: `support-actor-${suffix}`,
    isActive: true,
  })
  const permissions = await Promise.all(
    permissionSlugs.map((slug) =>
      Permission.updateOrCreate(
        { slug },
        {
          name: slug,
          slug,
          description: null,
        }
      )
    )
  )

  await role.related('permissions').sync(permissions.map((permission) => permission.id))

  return User.create({
    name: `Support User ${suffix}`,
    email: `support-${suffix}@example.com`,
    password: 'password123',
    roleId: role.id,
    isActive: true,
  })
}

test.group('Support module: tickets, dashboard, reports and internal endpoints', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('creates categories, subtypes, tickets, confirms draft, resolves and escalates to failure report', async ({
    assert,
    client,
  }) => {
    const actor = await createActor([
      'support_tickets.view',
      'support_tickets.create',
      'support_tickets.manage',
      'support_reports.view',
      'failure_reports.create',
    ])

    const suffix = uniqueSuffix()
    const headquarter = await Headquarter.create({ name: `Sede Test ${suffix}`, isActive: true })
    const location = await Location.create({
      headquarterId: headquarter.id,
      area: `Facturación ${suffix}`,
      isActive: true,
    })
    const equipment = await Equipment.create({
      internalCode: `IMP-${suffix}`,
      serial: `SN-IMP-${suffix}`,
      type: 'Impresora',
      brand: 'Epson',
      model: 'TM-T20',
      ownershipType: 'owned',
      status: 'active',
      headquarterId: headquarter.id,
      locationId: location.id,
    })

    const catRes = await client
      .post('/api/v1/support/categories')
      .loginAs(actor)
      .json({
        name: `Impresoras Test ${suffix}`,
        color: 'cyan',
      })
    catRes.assertStatus(201)
    const categoryId = (catRes.body() as { id: string }).id

    const subRes = await client
      .post('/api/v1/support/subtypes')
      .loginAs(actor)
      .json({
        categoryId,
        name: `Atasco térmico ${suffix}`,
        defaultPriority: 'high',
      })
    subRes.assertStatus(201)
    const subtypeId = (subRes.body() as { id: string }).id

    // Create a draft ticket (simulating voice capture)
    const draftRes = await client
      .post('/api/v1/support/tickets')
      .loginAs(actor)
      .json({
        title: 'Atasco en impresora térmica',
        problemSummary: 'La impresora de facturación atascó papel continuo.',
        resolutionSummary: 'Se retiró el atasco y se calibró el sensor.',
        categoryId,
        subtypeId,
        headquarterId: headquarter.id,
        locationId: location.id,
        equipmentId: equipment.id,
        priority: 'high',
        status: 'draft',
        source: 'voice_pwa',
        durationMinutes: 15,
      })
    draftRes.assertStatus(201)
    const draftBody = draftRes.body() as { id: string; status: string }
    const ticketId = draftBody.id
    assert.equal(draftBody.status, 'draft')

    // Confirm draft into resolved
    const confirmRes = await client
      .patch(`/api/v1/support/tickets/${ticketId}/confirm`)
      .loginAs(actor)
      .json({
        status: 'resolved',
        durationMinutes: 20,
      })
    confirmRes.assertStatus(200)
    const confirmBody = confirmRes.body() as {
      durationMinutes: number | null
      resolvedAt: string | null
      status: string
    }
    assert.equal(confirmBody.status, 'resolved')
    assert.isNotNull(confirmBody.resolvedAt)
    assert.equal(confirmBody.durationMinutes, 20)

    // Escalate to failure report
    const escalateRes = await client
      .post(`/api/v1/support/tickets/${ticketId}/escalate`)
      .loginAs(actor)
      .json({})
    escalateRes.assertStatus(200)
    const escalateBody = escalateRes.body() as {
      alreadyEscalated: boolean
      ticket: { failureReportId: string | null }
    }
    assert.isFalse(escalateBody.alreadyEscalated)
    assert.isNotNull(escalateBody.ticket.failureReportId)

    // Discard another draft
    const secondRes = await client
      .post('/api/v1/support/tickets')
      .loginAs(actor)
      .json({
        title: 'Borrador duplicado',
        problemSummary: 'Audio accidental',
        status: 'draft',
      })
    secondRes.assertStatus(201)
    const secondId = (secondRes.body() as { id: string }).id

    const deleteRes = await client
      .delete(`/api/v1/support/tickets/${secondId}`)
      .loginAs(actor)
    deleteRes.assertStatus(204)

    const listRes = await client.get('/api/v1/support/tickets').loginAs(actor)
    listRes.assertStatus(200)
    const listBody = listRes.body() as unknown as { data: Array<{ id: string }> }
    const ids = listBody.data.map((item) => item.id)
    assert.include(ids, ticketId)
    assert.notInclude(ids, secondId)
  })

  test('supports explicit occurredAt distinct from createdAt and defaults to registration time when omitted', async ({
    assert,
    client,
  }) => {
    const actor = await createActor(['support_tickets.view', 'support_tickets.create'])
    const explicitOccurredAt = '2026-12-18T08:15:00-05:00'

    const explicitRes = await client
      .post('/api/v1/support/tickets')
      .loginAs(actor)
      .json({
        title: 'Soporte realizado en fecha anterior',
        problemSummary: 'Se ajustó configuración de impresora.',
        status: 'resolved',
        occurredAt: explicitOccurredAt,
      })
    explicitRes.assertStatus(201)
    const explicitBody = explicitRes.body() as unknown as {
      createdAt: string
      occurredAt: string
    }
    assert.equal(
      DateTime.fromISO(explicitBody.occurredAt).toUTC().toISO(),
      DateTime.fromISO(explicitOccurredAt).toUTC().toISO()
    )
    assert.notEqual(
      DateTime.fromISO(explicitBody.occurredAt).toISODate(),
      DateTime.fromISO(explicitBody.createdAt).toISODate()
    )

    const defaultRes = await client
      .post('/api/v1/support/tickets')
      .loginAs(actor)
      .json({
        title: 'Soporte sin fecha explícita',
        problemSummary: 'Se atendió solicitud inmediata.',
        status: 'open',
      })
    defaultRes.assertStatus(201)
    const defaultBody = defaultRes.body() as unknown as {
      createdAt: string
      occurredAt: string
    }
    const diffSeconds = Math.abs(
      DateTime.fromISO(defaultBody.occurredAt).diff(DateTime.fromISO(defaultBody.createdAt), 'seconds').seconds
    )
    assert.isBelow(diffSeconds, 5)
  })

  test('computes dashboard, quarterly/annual reports, weekly averages, median and CSV export accurately', async ({
    assert,
    client,
  }) => {
    const actor = await createActor(['support_tickets.view', 'support_reports.view'])
    const suffix = uniqueSuffix()

    const printersCat = await SupportCategory.create({
      name: `Impresoras Rpt ${suffix}`,
      slug: `impresoras-rpt-${suffix}`,
      color: 'cyan',
      isActive: true,
      sortOrder: 1,
    })
    const accessCat = await SupportCategory.create({
      name: `Accesos Rpt ${suffix}`,
      slug: `accesos-rpt-${suffix}`,
      color: 'amber',
      isActive: true,
      sortOrder: 2,
    })

    const jamSub = await SupportSubtype.create({
      categoryId: printersCat.id,
      name: 'Atasco de papel',
      slug: `atasco-${suffix}`,
      defaultPriority: 'medium',
      isActive: true,
      sortOrder: 1,
    })
    const passSub = await SupportSubtype.create({
      categoryId: accessCat.id,
      name: 'Olvido de contraseña de equipo',
      slug: `olvido-pass-${suffix}`,
      defaultPriority: 'medium',
      isActive: true,
      sortOrder: 1,
    })

    const hq = await Headquarter.create({ name: `Sede Norte ${suffix}`, isActive: true })

    // Create 4 tickets in Q1 2026 (durations: 10, 20, 30, 60 -> avg 30, median 25)
    // Plus 1 draft (excluded from operational report counts, counted in draftTickets)
    const baseDate = DateTime.local(2026, 2, 10, 10, 0)
    await SupportTicket.createMany([
      {
        title: 'Impresora 1',
        problemSummary: 'Atasco',
        categoryId: printersCat.id,
        subtypeId: jamSub.id,
        headquarterId: hq.id,
        handledBy: actor.id,
        status: 'resolved',
        priority: 'medium',
        source: 'voice_pwa',
        durationMinutes: 10,
        occurredAt: baseDate,
        resolvedAt: baseDate.plus({ minutes: 10 }),
      },
      {
        title: 'Impresora 2',
        problemSummary: 'Atasco 2',
        categoryId: printersCat.id,
        subtypeId: jamSub.id,
        headquarterId: hq.id,
        handledBy: actor.id,
        status: 'resolved',
        priority: 'medium',
        source: 'telegram_voice',
        durationMinutes: 20,
        occurredAt: baseDate.plus({ days: 7 }),
        resolvedAt: baseDate.plus({ days: 7, minutes: 20 }),
      },
      {
        title: 'Contraseña 1',
        problemSummary: 'Olvido clave',
        categoryId: accessCat.id,
        subtypeId: passSub.id,
        headquarterId: hq.id,
        handledBy: actor.id,
        status: 'resolved',
        priority: 'medium',
        source: 'manual',
        durationMinutes: 30,
        occurredAt: baseDate.plus({ days: 14 }),
        resolvedAt: baseDate.plus({ days: 14, minutes: 30 }),
      },
      {
        title: 'Impresora 3 abierta',
        problemSummary: 'Pendiente repuesto',
        categoryId: printersCat.id,
        subtypeId: jamSub.id,
        headquarterId: hq.id,
        handledBy: actor.id,
        status: 'open',
        priority: 'high',
        source: 'manual',
        durationMinutes: 60,
        occurredAt: baseDate.plus({ days: 14 }),
      },
      {
        title: 'Borrador en espera',
        problemSummary: 'Pendiente confirmar',
        categoryId: printersCat.id,
        subtypeId: jamSub.id,
        headquarterId: hq.id,
        handledBy: actor.id,
        status: 'draft',
        priority: 'low',
        source: 'voice_pwa',
        occurredAt: baseDate.plus({ days: 15 }),
      },
    ])

    const reportRes = await client
      .get('/api/v1/support/reports')
      .qs({
        periodType: 'quarter',
        year: 2026,
        quarter: 1,
        headquarterId: hq.id,
      })
      .loginAs(actor)

    reportRes.assertStatus(200)
    const report = reportRes.body()

    assert.equal(report.summary.totalTickets, 4)
    assert.equal(report.summary.resolvedTickets, 3)
    assert.equal(report.summary.openTickets, 1)
    assert.equal(report.summary.draftTickets, 1)
    assert.equal(report.summary.resolutionRate, 75)
    assert.equal(report.summary.avgResolutionMinutes, 30)
    assert.equal(report.summary.medianResolutionMinutes, 25)
    assert.equal(report.summary.totalHoursInvested, 2)
    assert.isAbove(report.weeklyTrend.length, 10)
    assert.equal(report.byCategory[0].count, 3)
    assert.equal(report.byCategory[1].count, 1)
    assert.equal(report.topSubtypes[0].name, 'Atasco de papel')
    assert.equal(report.topSubtypes[0].count, 3)

    const csvRes = await client
      .get('/api/v1/support/reports/export')
      .qs({
        periodType: 'quarter',
        year: 2026,
        quarter: 1,
        headquarterId: hq.id,
      })
      .loginAs(actor)

    csvRes.assertStatus(200)
    assert.include(csvRes.text(), 'Caso #')
    assert.include(csvRes.text(), 'Fecha realización')
    assert.include(csvRes.text(), 'Fecha registro')
    assert.include(csvRes.text(), 'Impresora 1')
    assert.include(csvRes.text(), 'Olvido de contraseña de equipo')

    const dashboardRes = await client
      .get('/api/v1/support/dashboard')
      .qs({
        from: '2026-02-01',
        to: '2026-02-28',
        headquarterId: hq.id,
      })
      .loginAs(actor)

    dashboardRes.assertStatus(200)
    assert.equal(dashboardRes.body().summary.totalTickets, 4)
  })

  test('handles telegram link code verification and internal service token security', async ({
    assert,
    client,
  }) => {
    const actor = await createActor(['support_tickets.view', 'support_tickets.create'])
    const previousSecret = process.env.AI_SERVICE_SECRET
    process.env.AI_SERVICE_SECRET = 'test-secret-token'

    try {
      // Unauthenticated internal call must fail with 401
      const unauthRes = await client.get('/api/v1/internal/support/catalog-context')
      unauthRes.assertStatus(401)

      // Authenticated user generates 6-digit Telegram link code
      const codeRes = await client.post('/api/v1/support/telegram/link-code').loginAs(actor)
      codeRes.assertStatus(200)
      const linkCode = codeRes.body().linkCode as string
      assert.lengthOf(linkCode, 6)

      // Microservice verifies link code using X-Service-Token (no CSRF needed)
      const verifyRes = await client
        .post('/api/v1/internal/support/telegram/verify-link')
        .header('x-service-token', 'test-secret-token')
        .json({
          code: linkCode,
          telegramChatId: '99887766',
          telegramUserId: '99887766',
          telegramUsername: 'tecnico_ti',
          telegramFirstName: 'Carlos',
        })
      verifyRes.assertStatus(200)
      assert.equal(verifyRes.body().userId, actor.id)

      // Microservice creates ticket from Telegram voice analysis
      const createFromTgRes = await client
        .post('/api/v1/internal/support/tickets/from-telegram')
        .header('x-service-token', 'test-secret-token')
        .json({
          telegramChatId: '99887766',
          telegramMessageId: '501',
          source: 'telegram_voice',
          status: 'draft',
          analysis: {
            transcript: 'Restablecí la contraseña del equipo de recepción, demoré 10 minutos.',
            providerUsed: 'gemini:gemini-3.5-flash-lite',
            fallbackUsed: false,
            latencyMs: 1200,
            extracted: {
              transcript: 'Restablecí la contraseña del equipo de recepción, demoré 10 minutos.',
              title: 'Restablecimiento de contraseña en recepción',
              problemSummary: 'Usuario olvidó contraseña de inicio de sesión del equipo.',
              resolutionSummary: 'Se restableció la contraseña de acceso.',
              categorySlug: 'accesos-y-contrasenas',
              subtypeSlug: 'olvido-contrasena-equipo',
              priority: 'medium',
              suggestedStatus: 'resolved',
              durationMinutes: 10,
              headquarterName: null,
              locationHint: 'recepción',
              equipmentHint: null,
              requesterName: null,
              confidence: 0.94,
            },
          },
        })
      createFromTgRes.assertStatus(201)
      const createdTgBody = createFromTgRes.body() as { id: string; status: string }
      const tgTicketId = createdTgBody.id
      assert.equal(createdTgBody.status, 'draft')

      // Confirm via Telegram inline button action
      const actionRes = await client
        .post(`/api/v1/internal/support/tickets/${tgTicketId}/telegram-action`)
        .header('x-service-token', 'test-secret-token')
        .json({
          telegramChatId: '99887766',
          action: 'confirm_resolved',
        })
      actionRes.assertStatus(200)
      const actionBody = actionRes.body() as { ticket: { status: string } }
      assert.equal(actionBody.ticket.status, 'resolved')

      // Case A: explicit extracted.occurredAt overrides messageSentAt
      const explicitOccurredAt = '2026-12-20T09:30:00-05:00'
      const sentAtA = '2026-12-21T14:00:00-05:00'
      const explicitRes = await client
        .post('/api/v1/internal/support/tickets/from-telegram')
        .header('x-service-token', 'test-secret-token')
        .json({
          telegramChatId: '99887766',
          telegramMessageId: '502',
          messageSentAt: sentAtA,
          source: 'telegram_voice',
          status: 'draft',
          analysis: {
            transcript: 'Ayer a las 9:30 am revisé el router principal.',
            providerUsed: 'gemini:gemini-3.5-flash-lite',
            fallbackUsed: false,
            latencyMs: 900,
            extracted: {
              transcript: 'Ayer a las 9:30 am revisé el router principal.',
              title: 'Revisión de router principal',
              problemSummary: 'Intermitencia de red.',
              resolutionSummary: 'Reinicio y verificación.',
              categorySlug: null,
              subtypeSlug: null,
              priority: 'medium',
              suggestedStatus: 'resolved',
              durationMinutes: 20,
              occurredAt: explicitOccurredAt,
              headquarterName: null,
              locationHint: null,
              equipmentHint: null,
              requesterName: null,
              confidence: 0.9,
            },
          },
        })
      explicitRes.assertStatus(201)
      const explicitBody = explicitRes.body() as unknown as { occurredAt: string }
      assert.equal(
        DateTime.fromISO(explicitBody.occurredAt).toUTC().toISO(),
        DateTime.fromISO(explicitOccurredAt).toUTC().toISO()
      )

      // Case B: null extracted.occurredAt falls back to messageSentAt (not now)
      const sentAtB = '2026-12-19T11:45:00-05:00'
      const fallbackRes = await client
        .post('/api/v1/internal/support/tickets/from-telegram')
        .header('x-service-token', 'test-secret-token')
        .json({
          telegramChatId: '99887766',
          telegramMessageId: '503',
          messageSentAt: sentAtB,
          source: 'telegram_text',
          status: 'draft',
          analysis: {
            transcript: 'Configuré correo institucional en recepción.',
            providerUsed: 'gemini:gemini-3.5-flash-lite',
            fallbackUsed: false,
            latencyMs: 800,
            extracted: {
              transcript: 'Configuré correo institucional en recepción.',
              title: 'Configuración de correo',
              problemSummary: 'No recibía correos.',
              resolutionSummary: 'Se reconfiguró la cuenta.',
              categorySlug: null,
              subtypeSlug: null,
              priority: 'low',
              suggestedStatus: 'resolved',
              durationMinutes: 10,
              occurredAt: null,
              headquarterName: null,
              locationHint: null,
              equipmentHint: null,
              requesterName: null,
              confidence: 0.88,
            },
          },
        })
      fallbackRes.assertStatus(201)
      const fallbackBody = fallbackRes.body() as unknown as { occurredAt: string }
      assert.equal(
        DateTime.fromISO(fallbackBody.occurredAt).toUTC().toISO(),
        DateTime.fromISO(sentAtB).toUTC().toISO()
      )
    } finally {
      if (previousSecret === undefined) {
        delete process.env.AI_SERVICE_SECRET
      } else {
        process.env.AI_SERVICE_SECRET = previousSecret
      }
    }
  })
})
