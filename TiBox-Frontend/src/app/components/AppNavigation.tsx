import { useState } from 'react'
import { VIEW_PATHS } from '../routes'
import { AppNavigationButton, AppNavigationGroup } from './AppNavigationItems'
import { NavigationIcon } from './navigationIcons'
import './AppNavigation.css'

type AppNavigationProps = {
  alertAttentionCount: number
  canViewAlerts: boolean
  canViewAuditLogs: boolean
  canViewMaintenance: boolean
  canViewSettings: boolean
  canViewSupport: boolean
  canManageUsers: boolean
  canManageSystemLogs: boolean
  myCaseCount: number
  chatUnreadCount: number
  userName: string
  onLogout: () => void
}

type SidebarState = 'expanded' | 'collapsed'
export function AppNavigation({
  alertAttentionCount,
  canViewAlerts,
  canViewAuditLogs,
  canViewMaintenance,
  canViewSettings,
  canViewSupport,
  canManageUsers,
  canManageSystemLogs,
  chatUnreadCount,
  myCaseCount,
  userName,
  onLogout,
}: AppNavigationProps) {
  const [sidebarState, setSidebarState] = useState<SidebarState>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches
      ? 'collapsed'
      : 'expanded'
  )
  const isCollapsed = sidebarState === 'collapsed'

  function closeOnMobileNavigation() {
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      setSidebarState('collapsed')
    }
  }

  return (
    <aside className={isCollapsed ? 'app-sidebar app-sidebar--collapsed' : 'app-sidebar'}>
      <div className={isCollapsed ? 'cir-rail cir-rail--collapsed' : 'cir-rail'}>
        <div className="cir-rail__head">
          <div className={isCollapsed ? 'cir-rail__title cir-rail__title--collapsed' : 'cir-rail__title'}>
            <p>TIBOX</p>
          </div>
          <button
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Abrir menú principal' : 'Cerrar menú principal'}
            className="cir-rail__b cir-rail__b--toggle"
            title={isCollapsed ? 'Abrir menú principal' : 'Cerrar menú principal'}
            type="button"
            onClick={() => setSidebarState(isCollapsed ? 'expanded' : 'collapsed')}
          >
            <NavigationIcon name={isCollapsed ? 'panelOpen' : 'panelClose'} />
          </button>
        </div>

        <nav className="cir-rail__nav" aria-label="Navegación principal">
          <AppNavigationGroup isCollapsed={isCollapsed} title="Operación">
            <AppNavigationButton
              icon="inventory"
              isCollapsed={isCollapsed}
              label="Inventario"
              to={VIEW_PATHS.inventory}
              onNavigate={closeOnMobileNavigation}
            />
            <AppNavigationButton
              icon="loans"
              isCollapsed={isCollapsed}
              label="Préstamos"
              to={VIEW_PATHS.loans}
              onNavigate={closeOnMobileNavigation}
            />
            {canViewMaintenance && (
              <AppNavigationButton
                icon="calendar"
                isCollapsed={isCollapsed}
                label="Mantenimientos"
                to={VIEW_PATHS.maintenance}
                onNavigate={closeOnMobileNavigation}
              />
            )}
          </AppNavigationGroup>

          {(canViewAlerts || canViewSupport) && (
            <AppNavigationGroup isCollapsed={isCollapsed} title="Soporte">
              {canViewSupport && (
                <AppNavigationButton
                  icon="support"
                  isCollapsed={isCollapsed}
                  label="Casos e Informes"
                  to={VIEW_PATHS.support}
                  onNavigate={closeOnMobileNavigation}
                />
              )}
              {canViewAlerts && (
                <>
                  <AppNavigationButton
                    badge={myCaseCount}
                    icon="cases"
                    isCollapsed={isCollapsed}
                    label="Mis casos"
                    to={VIEW_PATHS.cases}
                    onNavigate={closeOnMobileNavigation}
                  />
                  <AppNavigationButton
                    badge={alertAttentionCount}
                    icon="alerts"
                    isCollapsed={isCollapsed}
                    label="Alertas"
                    to={VIEW_PATHS.alerts}
                    onNavigate={closeOnMobileNavigation}
                  />
                </>
              )}
            </AppNavigationGroup>
          )}

          <AppNavigationGroup isCollapsed={isCollapsed} title="Comunicación">
            <AppNavigationButton
              badge={chatUnreadCount}
              icon="chat"
              isCollapsed={isCollapsed}
              label="Chat"
              to={VIEW_PATHS.chat}
              onNavigate={closeOnMobileNavigation}
            />
          </AppNavigationGroup>

          <AppNavigationGroup isCollapsed={isCollapsed} title="Administración">
            {canManageUsers && (
              <AppNavigationButton
                icon="users"
                isCollapsed={isCollapsed}
                label="Usuarios"
                to={VIEW_PATHS.users}
                onNavigate={closeOnMobileNavigation}
              />
            )}
            {canManageSystemLogs && (
              <AppNavigationButton
                icon="logs"
                isCollapsed={isCollapsed}
                label="Logs del sistema"
                to={VIEW_PATHS.systemLogs}
                onNavigate={closeOnMobileNavigation}
              />
            )}
            {canViewAuditLogs && (
              <AppNavigationButton
                icon="audit"
                isCollapsed={isCollapsed}
                label="Auditoría"
                to={VIEW_PATHS.auditLogs}
                onNavigate={closeOnMobileNavigation}
              />
            )}
            {canViewSettings && (
              <AppNavigationButton
                icon="building"
                isCollapsed={isCollapsed}
                label="Sedes y Tipos"
                to={VIEW_PATHS.headquarters}
                onNavigate={closeOnMobileNavigation}
              />
            )}
            <AppNavigationButton
              icon="settings"
              isCollapsed={isCollapsed}
              label="Configuración"
              to={VIEW_PATHS.settings}
              onNavigate={closeOnMobileNavigation}
            />
          </AppNavigationGroup>
          <AppNavigationGroup isCollapsed={isCollapsed} title="Sistema">
            <AppNavigationButton
              icon="info"
              isCollapsed={isCollapsed}
              label="Información"
              to={VIEW_PATHS.info}
              onNavigate={closeOnMobileNavigation}
            />
          </AppNavigationGroup>
        </nav>

        <div className="cir-rail__footer">
          <div className="cir-rail__user" title={isCollapsed ? userName : undefined}>
            <span className="cir-rail__avatar" aria-hidden="true">
              <NavigationIcon name="user" />
            </span>
            <span className={isCollapsed ? 'sr-only' : 'cir-rail__user-name'}>{userName}</span>
          </div>
          <button
            className="cir-rail__logout"
            title={isCollapsed ? 'Cerrar sesión' : undefined}
            type="button"
            onClick={onLogout}
          >
            <NavigationIcon name="logout" />
            <span className={isCollapsed ? 'sr-only' : undefined}>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
