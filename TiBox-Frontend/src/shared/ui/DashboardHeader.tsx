import { NotificationBell } from './NotificationBell'
import type { NotificationItem } from '../hooks/useNotificationInbox'
import type { ActiveView } from '../types/ui'

type DashboardHeaderProps = {
  activeView: ActiveView
  notifications: NotificationItem[]
  notificationsEnabled: boolean
  showStats?: boolean
  status: 'loading' | 'ready' | 'error'
  unreadNotifications: number
  onClearNotifications: () => void
  onMarkNotificationsRead: () => void
  onOpenNotification?: (notification: NotificationItem) => void
  onToggleStats?: () => void
}

const viewHeaders: Record<ActiveView, { kicker: string; title: string }> = {
  inventory: { kicker: 'Operación', title: 'Inventario de equipos' },
  loans: { kicker: 'Operación', title: 'Préstamos' },
  maintenance: { kicker: 'Operación', title: 'Mantenimientos' },
  cases: { kicker: 'Soporte', title: 'Mis casos' },
  alerts: { kicker: 'Soporte', title: 'Alertas y seguimiento' },
  support: { kicker: 'Soporte', title: 'Casos, Dashboard e Informes' },
  chat: { kicker: 'Comunicación', title: 'Chat interno' },
  users: { kicker: 'Administración', title: 'Usuarios' },
  systemLogs: { kicker: 'Administración', title: 'Logs del sistema' },
  auditLogs: { kicker: 'Administración', title: 'Auditoría' },
  headquarters: { kicker: 'Administración', title: 'Sedes, ubicaciones y tipos' },
  settings: { kicker: 'Administración', title: 'Configuración' },
  info: { kicker: 'Sistema', title: 'Información del sistema' },
}

const statusLabel = {
  loading: 'Cargando datos',
  ready: 'Conectado',
  error: 'No se pudo conectar',
}

export function DashboardHeader({
  activeView,
  notifications,
  notificationsEnabled,
  onClearNotifications,
  showStats = true,
  status,
  unreadNotifications,
  onMarkNotificationsRead,
  onOpenNotification,
  onToggleStats,
}: DashboardHeaderProps) {
  const heading = viewHeaders[activeView]

  return (
    <header className="flex flex-row items-center justify-between gap-3 border-b border-slate-800 pb-3 sm:gap-4 sm:pb-5">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-cyan-300 sm:text-sm">
          TIBOX · {heading.kicker}
        </p>
        <h1 className="mt-1 text-xl font-semibold text-white sm:mt-2 sm:text-3xl">{heading.title}</h1>
      </div>
      <div className="flex min-w-0 flex-col items-end gap-2">
        <div className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-300 sm:px-4 sm:py-2 sm:text-sm">
          {statusLabel[status]}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 text-sm text-slate-400">
          {onToggleStats && (
            <button
              aria-label={showStats ? 'Ocultar estadísticas' : 'Mostrar estadísticas'}
              aria-pressed={showStats}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-700 px-2.5 text-xs font-medium text-slate-300 transition hover:border-cyan-500 hover:text-white"
              title={showStats ? 'Ocultar estadísticas' : 'Mostrar estadísticas'}
              type="button"
              onClick={onToggleStats}
            >
              <StatsToggleIcon hidden={!showStats} />
              <span className="hidden sm:inline">
                {showStats ? 'Ocultar estadísticas' : 'Mostrar estadísticas'}
              </span>
            </button>
          )}
          {notificationsEnabled && (
            <NotificationBell
              notifications={notifications}
              unreadCount={unreadNotifications}
              onClear={onClearNotifications}
              onMarkAllRead={onMarkNotificationsRead}
              onOpenNotification={onOpenNotification}
            />
          )}
        </div>
      </div>
    </header>
  )
}

function StatsToggleIcon({ hidden }: { hidden: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M3 3v18h18" />
      <path d="M7 14v4" />
      <path d="M12 10v8" />
      <path d="M17 6v12" />
      {hidden && <path d="M4 4l16 16" />}
    </svg>
  )
}
