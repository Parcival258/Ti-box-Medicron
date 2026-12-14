import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const SupportCategoriesController = () =>
  import('#controllers/support/support_categories_controller')
const SupportTicketsController = () => import('#controllers/support/support_tickets_controller')
const SupportReportsController = () => import('#controllers/support/support_reports_controller')
const SupportIntegrationsController = () =>
  import('#controllers/support/support_integrations_controller')
const InternalSupportController = () => import('#controllers/support/internal_support_controller')

export default function supportRoutes() {
  router
    .group(() => {
      router
        .get('categories', [SupportCategoriesController, 'index'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.view', 'support_reports.view'],
          })
        )
        .as('support.categories.index')
      router
        .post('categories', [SupportCategoriesController, 'storeCategory'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.categories.store')
      router
        .patch('categories/:id', [SupportCategoriesController, 'updateCategory'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.categories.update')
      router
        .post('subtypes', [SupportCategoriesController, 'storeSubtype'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.subtypes.store')
      router
        .patch('subtypes/:id', [SupportCategoriesController, 'updateSubtype'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.subtypes.update')

      router
        .get('dashboard', [SupportReportsController, 'dashboard'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_reports.view', 'support_tickets.view'],
          })
        )
        .as('support.dashboard')
      router
        .get('reports', [SupportReportsController, 'report'])
        .use(middleware.permission({ permissions: ['support_reports.view'] }))
        .as('support.reports.index')
      router
        .get('reports/export', [SupportReportsController, 'exportCsv'])
        .use(middleware.permission({ permissions: ['support_reports.view'] }))
        .as('support.reports.export')
      router
        .post('reports/executive-summary', [SupportReportsController, 'executiveSummary'])
        .use(middleware.permission({ permissions: ['support_reports.view'] }))
        .as('support.reports.executive_summary')

      router
        .get('tickets', [SupportTicketsController, 'index'])
        .use(middleware.permission({ permissions: ['support_tickets.view'] }))
        .as('support.tickets.index')
      router
        .post('tickets', [SupportTicketsController, 'store'])
        .use(middleware.permission({ permissions: ['support_tickets.create'] }))
        .as('support.tickets.store')
      router
        .post('tickets/from-voice', [SupportTicketsController, 'fromVoice'])
        .use(middleware.permission({ permissions: ['support_tickets.create'] }))
        .as('support.tickets.from_voice')
      router
        .post('tickets/from-text', [SupportTicketsController, 'fromText'])
        .use(middleware.permission({ permissions: ['support_tickets.create'] }))
        .as('support.tickets.from_text')
      router
        .get('tickets/:id', [SupportTicketsController, 'show'])
        .use(middleware.permission({ permissions: ['support_tickets.view'] }))
        .as('support.tickets.show')
      router
        .patch('tickets/:id', [SupportTicketsController, 'update'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.tickets.update')
      router
        .patch('tickets/:id/confirm', [SupportTicketsController, 'confirm'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.create', 'support_tickets.manage'],
          })
        )
        .as('support.tickets.confirm')
      router
        .patch('tickets/:id/resolve', [SupportTicketsController, 'resolve'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.create', 'support_tickets.manage'],
          })
        )
        .as('support.tickets.resolve')
      router
        .post('tickets/:id/escalate', [SupportTicketsController, 'escalate'])
        .use(middleware.permission({ permissions: ['support_tickets.manage'] }))
        .as('support.tickets.escalate')
      router
        .get('tickets/:id/audio', [SupportTicketsController, 'audio'])
        .use(middleware.permission({ permissions: ['support_tickets.view'] }))
        .as('support.tickets.audio')
      router
        .delete('tickets/:id', [SupportTicketsController, 'destroy'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.create', 'support_tickets.manage'],
          })
        )
        .as('support.tickets.destroy')

      router
        .get('integrations/status', [SupportIntegrationsController, 'status'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.view', 'support_integrations.manage'],
          })
        )
        .as('support.integrations.status')
      router
        .get('integrations/config', [SupportIntegrationsController, 'getConfig'])
        .use(middleware.permission({ permissions: ['support_integrations.manage'] }))
        .as('support.integrations.config.show')
      router
        .put('integrations/config', [SupportIntegrationsController, 'updateConfig'])
        .use(middleware.permission({ permissions: ['support_integrations.manage'] }))
        .as('support.integrations.config.update')
      router
        .post('integrations/test', [SupportIntegrationsController, 'testConnection'])
        .use(middleware.permission({ permissions: ['support_integrations.manage'] }))
        .as('support.integrations.test')

      router
        .get('telegram/link', [SupportIntegrationsController, 'telegramLinkStatus'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.view', 'support_tickets.create'],
          })
        )
        .as('support.telegram.link.show')
      router
        .post('telegram/link-code', [SupportIntegrationsController, 'generateTelegramCode'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.create', 'support_tickets.manage'],
          })
        )
        .as('support.telegram.link.code')
      router
        .delete('telegram/link', [SupportIntegrationsController, 'unlinkTelegram'])
        .use(
          middleware.permission({
            mode: 'any',
            permissions: ['support_tickets.create', 'support_tickets.manage'],
          })
        )
        .as('support.telegram.link.destroy')
    })
    .prefix('support')
    .use(middleware.auth())

  router
    .group(() => {
      router
        .get('catalog-context', [InternalSupportController, 'catalogContext'])
        .as('internal.support.catalog_context')
      router
        .post('telegram/verify-link', [InternalSupportController, 'verifyTelegramLink'])
        .as('internal.support.telegram.verify_link')
      router
        .get('telegram/user/:chatId', [InternalSupportController, 'getUserByTelegramChat'])
        .as('internal.support.telegram.user')
      router
        .post('tickets/from-telegram', [InternalSupportController, 'createTicketFromTelegram'])
        .as('internal.support.tickets.from_telegram')
      router
        .post('tickets/:id/telegram-action', [InternalSupportController, 'applyTelegramAction'])
        .as('internal.support.tickets.telegram_action')
      router
        .get('telegram/pending/:chatId', [InternalSupportController, 'listPendingForTelegram'])
        .as('internal.support.telegram.pending')
      router
        .get('telegram/summary/:chatId', [InternalSupportController, 'weeklySummaryForTelegram'])
        .as('internal.support.telegram.summary')
    })
    .prefix('internal/support')
    .use(middleware.serviceToken())
}
