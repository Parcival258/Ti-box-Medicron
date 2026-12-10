import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'

const AuditLogsController = () => import('#controllers/system/audit_logs_controller')

export default function auditLogRoutes() {
  router
    .get('audit-logs', [AuditLogsController, 'index'])
    .use(middleware.auth())
    .use(middleware.permission({ permissions: ['audit_logs.view'] }))
    .as('audit_logs.index')
}
