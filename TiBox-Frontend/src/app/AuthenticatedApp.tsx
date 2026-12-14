import { AppNavigation } from './components/AppNavigation'
import { VoiceCaptureFab } from '@/features/support/components/VoiceCaptureFab'
import {
  DashboardHeader,
  MetricGrid,
  SuccessNotice,
  type DashboardMetricKey,
} from '@/shared/ui'
import { useWorkspaceController } from './hooks/useWorkspaceController'
import { useSuccessNotice } from '@/shared/hooks/useSuccessNotice'
import { useUserPreferences } from '@/shared/hooks/useUserPreferences'
import type { User } from '@/features/users/types'
import type { AuthState } from '@/shared/types/ui'
import { AppOverlays } from './AppOverlays'
import { AppView } from './AppView'
import { useConfirmAction } from './hooks/useConfirmAction'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { VIEW_PATHS, viewFromPath } from './routes'
import './App.css'

type AuthenticatedAppProps = {
  authStatus: AuthState
  onLogout: () => Promise<unknown>
  user: User | null
}

export function AuthenticatedApp({ authStatus, onLogout, user }: AuthenticatedAppProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const confirmation = useConfirmAction()
  const { clearSuccess, showSuccess, successNotice } = useSuccessNotice()
  const { preferences, updatePreferences } = useUserPreferences(user?.id ?? null)
  const workspace = useWorkspaceController({
    authStatus,
    equipmentPageSize: preferences.equipmentPerPage,
    notificationsEnabled: preferences.notificationsEnabled,
    notificationSoundEnabled: preferences.notificationSoundEnabled,
    showSuccess,
    user,
  })
  const { actions, metrics, notifications, permissions, state } = workspace

  function handleLogout() {
    return onLogout().finally(() => {
      actions.resetWorkspace()
      navigate('/', { replace: true })
    })
  }

  function handleOpenNotification(notification: typeof notifications.items[number]) {
    if (notification.action?.type === 'chat' && notification.action.conversationId) {
      actions.setActiveView('chat')
      void workspace.chat.openConversation(notification.action.conversationId)
    }
  }

  function handleSelectMetric(metricKey: DashboardMetricKey) {
    if (metricKey === 'upcomingMaintenance' || metricKey === 'overdueMaintenance') {
      if (permissions.canViewMaintenance) {
        actions.setActiveView('maintenance')
      }
      return
    }

    actions.setActiveView('inventory')
    const baseFilters = {
      orderBy: state.equipmentFilters.orderBy,
      orderDirection: state.equipmentFilters.orderDirection,
      page: 1,
      perPage: state.equipmentFilters.perPage,
    }

    if (metricKey === 'total') {
      actions.handleChangeEquipmentFilters(baseFilters)
    } else if (metricKey === 'active') {
      actions.handleChangeEquipmentFilters({ ...baseFilters, status: 'active' })
    } else if (metricKey === 'inMaintenance') {
      actions.handleChangeEquipmentFilters({ ...baseFilters, status: 'in_maintenance' })
    } else if (metricKey === 'damaged') {
      actions.handleChangeEquipmentFilters({ ...baseFilters, status: 'damaged' })
    } else if (metricKey === 'expiringLeases') {
      actions.handleChangeEquipmentFilters({
        ...baseFilters,
        ownershipType: 'leased',
        orderBy: 'leaseUntil',
        orderDirection: 'asc',
      })
    } else if (metricKey === 'expiringWarranties') {
      actions.handleChangeEquipmentFilters({
        ...baseFilters,
        orderBy: 'warrantyUntil',
        orderDirection: 'asc',
      })
    }
  }

  const canViewSupport = permissions.canViewSupportTickets || permissions.canViewSupportReports
  const requestedView = viewFromPath(location.pathname)
  const canOpenRequestedView =
    requestedView !== null &&
    (requestedView !== 'loans' || permissions.canViewEquipmentLoans) &&
    (requestedView !== 'maintenance' || permissions.canViewMaintenance) &&
    (requestedView !== 'headquarters' || permissions.canViewSettings) &&
    (requestedView !== 'users' || permissions.canManageUsers) &&
    (requestedView !== 'systemLogs' || permissions.canManageSystemLogs) &&
    (requestedView !== 'auditLogs' || permissions.canViewAuditLogs) &&
    (requestedView !== 'support' || canViewSupport) &&
    (!['alerts', 'cases'].includes(requestedView) || permissions.canViewAlerts)

  const showsMetricsView = ['inventory', 'loans', 'maintenance', 'alerts', 'cases'].includes(state.activeView)

  if (!canOpenRequestedView) {
    return <Navigate replace to={VIEW_PATHS.inventory} />
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="app-shell flex min-h-screen w-full flex-col gap-3 px-3 py-2 sm:gap-6 sm:px-6 sm:py-6 lg:flex-row xl:px-8">
        <AppNavigation
          alertAttentionCount={metrics.alertAttentionCount}
          canManageUsers={permissions.canManageUsers}
          canManageSystemLogs={permissions.canManageSystemLogs}
          canViewAlerts={permissions.canViewAlerts}
          canViewAuditLogs={permissions.canViewAuditLogs}
          canViewMaintenance={permissions.canViewMaintenance}
          canViewSettings={permissions.canViewSettings}
          canViewSupport={canViewSupport}
          chatUnreadCount={workspace.chat.unreadCount}
          myCaseCount={metrics.myCaseCount}
          userName={user?.name ?? 'Usuario'}
          onLogout={handleLogout}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardHeader
            activeView={state.activeView}
            notifications={notifications.items}
            notificationsEnabled={preferences.notificationsEnabled}
            showStats={preferences.showDashboardStats}
            status={state.status}
            unreadNotifications={notifications.unreadCount}
            onClearNotifications={notifications.clear}
            onMarkNotificationsRead={notifications.markAllAsRead}
            onOpenNotification={handleOpenNotification}
            onToggleStats={
              showsMetricsView
                ? () => updatePreferences({ showDashboardStats: !preferences.showDashboardStats })
                : undefined
            }
          />
          {showsMetricsView && (
            <div
              aria-hidden={!preferences.showDashboardStats}
              className={`stats-collapse ${preferences.showDashboardStats ? 'stats-collapse--open' : ''}`}
              inert={!preferences.showDashboardStats}
            >
              <div className="stats-collapse__inner">
                <MetricGrid
                  dashboard={state.dashboard}
                  size={preferences.dashboardStatsSize}
                  onSelectMetric={handleSelectMetric}
                />
              </div>
            </div>
          )}
          {successNotice && (
            <SuccessNotice
              message={successNotice.message}
              subText={successNotice.subText}
              onClose={clearSuccess}
            />
          )}

          <div className={showsMetricsView ? '' : 'mt-4 sm:mt-6'}>
            <AppView
              preferences={preferences}
              requestConfirmation={confirmation.request}
              showSuccess={showSuccess}
              updatePreferences={updatePreferences}
              user={user}
              workspace={workspace}
            />
          </div>
        </div>

        {permissions.canCreateSupportTickets && state.activeView !== 'support' && (
          <VoiceCaptureFab
            catalogs={state.equipmentCatalogs}
            onTicketCreated={(msg) => showSuccess(msg)}
          />
        )}

        <AppOverlays confirmation={confirmation} workspace={workspace} />
      </div>
    </main>
  )
}
