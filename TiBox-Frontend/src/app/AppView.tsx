import { lazy, Suspense } from 'react'
import { AppLoader } from '@/shared/ui/Loaders'
import type { useWorkspaceController } from './hooks/useWorkspaceController'
import type { User } from '@/features/users/types'
import type { UserPreferences } from '@/shared/types/ui'
import type { ConfirmAction } from './hooks/useConfirmAction'
import type { Alert } from '@/features/alerts/types'

const AlertsPage = lazy(() =>
  import('@/features/alerts/pages/AlertsPage').then((module) => ({ default: module.AlertsPage }))
)
const MyCasesPage = lazy(() =>
  import('@/features/alerts/pages/MyCasesPage').then((module) => ({ default: module.MyCasesPage }))
)
const ChatPage = lazy(() =>
  import('@/features/chat/pages/ChatPage').then((module) => ({ default: module.ChatPage }))
)
const InfoPage = lazy(() =>
  import('@/features/info/pages/InfoPage').then((module) => ({ default: module.InfoPage }))
)
const InventoryPage = lazy(() =>
  import('@/features/inventory/pages/InventoryPage').then((module) => ({
    default: module.InventoryPage,
  }))
)
const EquipmentLoansPage = lazy(() =>
  import('@/features/loans/pages/EquipmentLoansPage').then((module) => ({
    default: module.EquipmentLoansPage,
  }))
)
const MaintenancePage = lazy(() =>
  import('@/features/maintenance/pages/MaintenancePage').then((module) => ({
    default: module.MaintenancePage,
  }))
)
const AuditLogsPage = lazy(() =>
  import('@/features/settings/pages/AuditLogsPage').then((module) => ({
    default: module.AuditLogsPage,
  }))
)
const ConfigurationPage = lazy(() =>
  import('@/features/settings/pages/ConfigurationPage').then((module) => ({
    default: module.ConfigurationPage,
  }))
)
const HeadquartersPage = lazy(() =>
  import('@/features/settings/pages/SettingsPage').then((module) => ({
    default: module.HeadquartersPage,
  }))
)
const SystemLogsPage = lazy(() =>
  import('@/features/settings/pages/SystemLogsPage').then((module) => ({
    default: module.SystemLogsPage,
  }))
)
const UserManagementPage = lazy(() =>
  import('@/features/users/pages/UserManagementPage').then((module) => ({
    default: module.UserManagementPage,
  }))
)
const SupportPage = lazy(() =>
  import('@/features/support/pages/SupportPage').then((module) => ({
    default: module.SupportPage,
  }))
)

type Workspace = ReturnType<typeof useWorkspaceController>

type AppViewProps = {
  preferences: UserPreferences
  requestConfirmation: (action: ConfirmAction) => void
  showSuccess: (message: string, subText?: string) => void
  updatePreferences: (changes: Partial<UserPreferences>) => void
  user: User | null
  workspace: Workspace
}

export function AppView({
  preferences,
  requestConfirmation,
  showSuccess,
  updatePreferences,
  user,
  workspace,
}: AppViewProps) {
  const { actions, notifications, permissions, state } = workspace

  function openAlertTarget(alert: Alert) {
    const targetView = alertTargetView(alert)

    if (targetView === 'loans' && permissions.canViewEquipmentLoans) {
      actions.setActiveView('loans')
      return
    }

    if (targetView === 'maintenance' && permissions.canViewMaintenance) {
      actions.setActiveView('maintenance')
      return
    }

    if (targetView === 'cases' && permissions.canViewAlerts) {
      actions.setActiveView('cases')
      return
    }

    actions.setActiveView('inventory')
  }

  return (
    <div className="app-view-transition" key={state.activeView}>
      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center py-16">
            <AppLoader label="Cargando vista..." />
          </div>
        }
      >
        {state.activeView === 'inventory' && (
          <InventoryPage
            canAssignEquipment={permissions.canAssignEquipment}
            canCreateEquipment={permissions.canCreateEquipment}
            canCreateFailureReports={permissions.canCreateFailureReports}
            canCreateMaintenance={permissions.canCreateMaintenance}
            canDeleteEquipment={permissions.canDeleteEquipment}
            canManageEquipmentAttachments={permissions.canManageEquipmentAttachments}
            canManageFailureReports={permissions.canManageFailureReports}
            canReturnEquipment={permissions.canReturnEquipment}
            canUpdateEquipment={permissions.canUpdateEquipment}
            catalogs={state.equipmentCatalogs}
            equipment={state.equipment}
            filters={state.equipmentFilters}
            lifeSheet={state.lifeSheet}
          lifeSheetStatus={state.lifeSheetStatus}
          pagination={state.equipmentMeta}
          selectedEquipmentId={state.selectedEquipmentId}
          status={state.status}
          onAssignEquipment={actions.assignEquipment}
          onChangeFilters={actions.handleChangeEquipmentFilters}
          onCreateCorrectiveMaintenance={
            permissions.canCreateMaintenance && permissions.canManageFailureReports
              ? async (failureReportId) => {
                  await actions.handleCreateCorrectiveFromFailure(failureReportId)
                }
              : undefined
          }
          onCreateEquipment={actions.openCreateEquipment}
          onCreateFailure={actions.createFailure}
          onCreateMaintenanceRecord={actions.createMaintenanceRecord}
          onDeleteAttachment={(attachmentId) =>
            requestConfirmation({
              confirmLabel: 'Retirar adjunto',
              message: 'El adjunto se eliminará de la hoja de vida del equipo.',
              onConfirm: () => {
                void actions.deleteAttachment(attachmentId)
              },
              title: 'Confirmar retiro',
            })
          }
          onDeleteEquipment={(equipmentId) =>
            requestConfirmation({
              confirmLabel: 'Retirar equipo',
              message: 'El equipo saldra del inventario activo. Su historial se conserva para consulta.',
              onConfirm: () => actions.handleDeleteEquipment(equipmentId),
              title: 'Confirmar retiro',
            })
          }
          onDownloadImportTemplate={actions.handleDownloadEquipmentImportTemplate}
          onEditEquipment={actions.openEditEquipment}
          onExportEquipment={actions.handleExportEquipment}
          onImportEquipment={actions.handleImportEquipment}
          onOpenEquipmentDetails={actions.openEquipmentDetails}
          onRestoreEquipment={(equipmentId) =>
            requestConfirmation({
              confirmLabel: 'Reintegrar equipo',
              message: 'El equipo volvera al inventario activo con estado Activo.',
              onConfirm: () => actions.handleRestoreEquipment(equipmentId),
              title: 'Confirmar reintegro',
            })
          }
          onResolveFailure={actions.resolveFailure}
          onReturnEquipment={actions.returnEquipment}
          onSelectEquipment={actions.handleSelectEquipment}
          onUploadAttachment={actions.uploadAttachment}
        />
      )}

      {state.activeView === 'loans' && permissions.canViewEquipmentLoans && (
        <EquipmentLoansPage
          canCreate={permissions.canAssignEquipment}
          canRequest={permissions.canViewEquipmentLoans}
          canReturn={permissions.canReturnEquipment}
          catalogs={state.equipmentCatalogs}
          loans={state.equipmentLoans}
          requestableEquipment={state.requestableEquipment}
          status={state.equipmentLoansStatus}
          onApproveLoan={actions.approveEquipmentLoan}
          onCreateLoan={actions.createEquipmentLoan}
          onRejectLoan={actions.rejectEquipmentLoan}
          onRequestLoan={actions.requestEquipmentLoan}
          onReturnLoan={actions.returnEquipmentLoan}
        />
      )}

      {state.activeView === 'maintenance' && permissions.canViewMaintenance && (
        <MaintenancePage
          canClose={permissions.canCloseMaintenance}
          canCreate={permissions.canCreateMaintenance}
          canManageGroups={permissions.canUpdateEquipment}
          canUpdate={permissions.canUpdateMaintenance}
          catalogs={state.equipmentCatalogs}
          equipment={state.maintenanceEquipment}
          equipmentGroups={state.equipmentGroups}
          filters={state.maintenanceFilters}
          metrics={state.maintenanceMetrics}
          records={state.maintenanceRecords}
          recordsMeta={state.maintenanceRecordsMeta}
          requestConfirmation={requestConfirmation}
          scheduleFilters={state.maintenanceScheduleFilters}
          schedules={state.maintenanceSchedules}
          schedulesMeta={state.maintenanceSchedulesMeta}
          scheduleSummary={state.maintenanceScheduleSummary}
          status={state.maintenanceStatus}
          onChangeFilters={(filters) => {
            actions.setMaintenanceFilters(filters)
            actions.refreshMaintenanceRecords(filters)
          }}
          onChangeScheduleFilters={(scheduleFilters) => {
            actions.setMaintenanceScheduleFilters(scheduleFilters)
            actions.refreshMaintenanceSchedules(scheduleFilters)
          }}
          onCreateGroup={actions.createEquipmentGroup}
          onDeleteGroup={actions.deleteEquipmentGroup}
          onFindRecordByScheduleId={actions.findMaintenanceRecordByScheduleId}
          onUpdateGroup={actions.updateEquipmentGroup}
          onCancel={(scheduleId) =>
            requestConfirmation({
              confirmLabel: 'Cancelar mantenimiento',
              message: 'El mantenimiento programado pasara a estado Cancelado y saldra de la agenda activa.',
              title: 'Confirmar cancelacion',
              onConfirm: () => {
                void actions.handleScheduleAction(
                  () => actions.cancelMaintenanceSchedule(scheduleId),
                  {
                    message: 'Mantenimiento cancelado',
                    subText: 'La programacion fue cancelada correctamente.',
                  }
                )
              },
            })
          }
          onCreateSchedule={() => {
            actions.setScheduleFormGroupId(null)
            actions.setIsScheduleFormOpen(true)
          }}
          onScheduleGroup={(groupId) => {
            actions.setScheduleFormGroupId(groupId)
            actions.setIsScheduleFormOpen(true)
          }}
          onFinish={actions.handleFinishSchedule}
          onMarkPending={(scheduleId) =>
            actions.handleScheduleAction(() => actions.markMaintenancePending(scheduleId), {
              message: 'Mantenimiento pendiente',
            })
          }
          onReschedule={(scheduleId, scheduledFor) =>
            actions.handleScheduleAction(
              () => actions.rescheduleMaintenanceSchedule(scheduleId, scheduledFor),
              {
                message: 'Mantenimiento reprogramado',
              }
            )
          }
          onStart={(scheduleId) =>
            actions.handleScheduleAction(() => actions.startMaintenanceSchedule(scheduleId), {
              message: 'Mantenimiento iniciado',
              subText: 'El equipo paso a estado En mantenimiento.',
            })
          }
          onUpdateClosure={actions.updateMaintenanceClosure}
          onUpdateExecution={actions.updateMaintenanceExecution}
          onUpdateReception={actions.updateMaintenanceReception}
          onUploadEvidence={actions.uploadMaintenanceAttachment}
          onDeleteEvidence={actions.deleteMaintenanceAttachment}
        />
      )}

      {state.activeView === 'headquarters' && permissions.canViewSettings && (
        <HeadquartersPage
          canManageEquipmentTypes={permissions.canManageEquipmentTypes}
          canManageHeadquarters={permissions.canManageHeadquarters}
          canManageLocations={permissions.canManageLocations}
          equipmentTypes={state.equipmentTypes}
          headquarters={state.headquarters}
          locations={state.locations}
          onCreateEquipmentType={actions.createEquipmentType}
          onCreateHeadquarter={actions.createHeadquarter}
          onCreateLocation={actions.createLocation}
          onDeactivateEquipmentType={actions.deactivateEquipmentType}
          onDeactivateHeadquarter={(headquarterId) =>
            requestConfirmation({
              confirmLabel: 'Desactivar sede',
              message: 'La sede quedara inactiva para nuevas asignaciones. Las ubicaciones y equipos existentes no se eliminan.',
              onConfirm: () => actions.deactivateHeadquarter(headquarterId),
              title: 'Confirmar desactivacion',
            })
          }
          onDeactivateLocation={(locationId) =>
            requestConfirmation({
              confirmLabel: 'Desactivar ubicacion',
              message: 'La ubicacion quedara inactiva para nuevas asignaciones. Los equipos ya asociados conservan su historial.',
              onConfirm: () => actions.deactivateLocation(locationId),
              title: 'Confirmar desactivacion',
            })
          }
          onUpdateEquipmentType={actions.updateEquipmentType}
          onUpdateHeadquarter={actions.updateHeadquarter}
          onUpdateLocation={actions.updateLocation}
        />
      )}

      {state.activeView === 'settings' && (
        <ConfigurationPage
          notificationsCount={notifications.items.length}
          preferences={preferences}
          onChange={updatePreferences}
          onClearNotifications={notifications.clear}
        />
      )}

      {state.activeView === 'systemLogs' && permissions.canManageSystemLogs && (
        <SystemLogsPage requestConfirmation={requestConfirmation} />
      )}

      {state.activeView === 'auditLogs' && permissions.canViewAuditLogs && <AuditLogsPage />}

      {state.activeView === 'users' && permissions.canManageUsers && (
        <UserManagementPage
          currentUserId={user?.id ?? null}
          requestConfirmation={requestConfirmation}
        />
      )}

      {state.activeView === 'alerts' && permissions.canViewAlerts && (
        <AlertsPage
          alerts={state.alerts}
          canManage={permissions.canManageAlerts}
          currentUserId={user?.id ?? null}
          isRunning={state.isRunningAlerts}
          status={state.alertsStatus}
          technicians={state.equipmentCatalogs?.technicians ?? []}
          onAcknowledge={(alertId) =>
            actions.handleAlertAction(() => actions.acknowledgeAlert(alertId), 'Alerta reconocida')
          }
          onAssign={(alertId, assignedTo) =>
            actions.handleAlertAction(() => actions.assignAlert(alertId, assignedTo), 'Alerta asignada')
          }
          onDismiss={(alertId) =>
            actions.handleAlertAction(() => actions.dismissAlert(alertId), 'Alerta quitada')
          }
          onOpenTarget={openAlertTarget}
          onResolve={(alertId) =>
            actions.handleAlertAction(() => actions.resolveAlert(alertId), 'Alerta resuelta')
          }
          onRunChecks={actions.handleRunAlertChecks}
          onSelfAssign={(alertId) =>
            actions.handleAlertAction(() => actions.selfAssignAlert(alertId), 'Falla tomada')
          }
        />
      )}

      {state.activeView === 'cases' && permissions.canViewAlerts && (
        <MyCasesPage
          alerts={state.alerts}
          canCreateMaintenance={
            permissions.canCreateMaintenance && permissions.canManageFailureReports
          }
          currentUserId={user?.id ?? null}
          status={state.alertsStatus}
          onAddNote={(alertId, note) =>
            actions.handleAlertAction(() => actions.addAlertNote(alertId, note), 'Nota guardada')
          }
          onCreateCorrectiveFromAlert={async (alert) => {
            await actions.handleCreateCorrectiveFromFailure(alert.entityId)
            actions.setActiveView('maintenance')
          }}
          onDismiss={(alertId) =>
            actions.handleAlertAction(() => actions.dismissAlert(alertId), 'Caso quitado')
          }
          onResolveCase={(alert) => {
            const action =
              alert.entityType === 'failure_report'
                ? () => actions.resolveFailureReport(alert.entityId)
                : () => actions.resolveAlert(alert.id)

            actions.handleAlertAction(action, 'Caso cerrado')
          }}
        />
      )}

      {state.activeView === 'chat' && (
        <ChatPage
          chat={workspace.chat}
          currentUserId={user?.id ?? null}
          requestConfirmation={requestConfirmation}
        />
      )}

      {state.activeView === 'support' &&
        (permissions.canViewSupportTickets || permissions.canViewSupportReports) && (
          <SupportPage
            canCreate={permissions.canCreateSupportTickets}
            canManage={permissions.canManageSupportTickets}
            canManageIntegrations={permissions.canManageSupportIntegrations}
            canViewReports={permissions.canViewSupportReports}
            canViewTickets={permissions.canViewSupportTickets}
            catalogs={state.equipmentCatalogs}
            requestConfirmation={requestConfirmation}
            showSuccess={showSuccess}
          />
        )}

        {state.activeView === 'info' && <InfoPage />}
      </Suspense>
    </div>
  )
}

function alertTargetView(alert: Alert) {
  if (alert.entityType === 'equipment_loan' || alert.type.startsWith('equipment_loan_')) {
    return 'loans'
  }

  if (alert.entityType === 'maintenance_schedule' || alert.type.includes('maintenance')) {
    return 'maintenance'
  }

  if (alert.entityType === 'failure_report' || alert.type === 'damaged_equipment_reported') {
    return 'cases'
  }

  return 'inventory'
}
