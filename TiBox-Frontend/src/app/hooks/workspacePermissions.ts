import type { User } from '@/features/users/types'
import { can } from '@/shared/utils/permissions'

export function buildWorkspacePermissions(user: User | null) {
  return {
    canAssignEquipment: can(user, 'equipment.assign'),
    canCloseMaintenance: can(user, 'maintenance.close'),
    canCreateEquipment: can(user, 'equipment.create'),
    canCreateFailureReports: can(user, 'failure_reports.create'),
    canCreateMaintenance: can(user, 'maintenance.create'),
    canDeleteEquipment: can(user, 'equipment.delete'),
    canManageAlerts: can(user, 'alerts.manage'),
    canManageEquipmentAttachments: can(user, 'equipment.attachments.manage'),
    canManageFailureReports: can(user, 'failure_reports.manage'),
    canViewFailureReports: can(user, 'failure_reports.view'),
    canReturnEquipment: can(user, 'equipment.return'),
    canUpdateEquipment: can(user, 'equipment.update'),
    canViewEquipmentLoans: can(user, 'equipment.view'),
    canUpdateMaintenance: can(user, 'maintenance.update'),
    canViewAlerts: can(user, 'alerts.view'),
    canViewMaintenance: can(user, 'maintenance.view'),
    canViewSupportTickets: can(user, 'support_tickets.view'),
    canCreateSupportTickets: can(user, 'support_tickets.create'),
    canManageSupportTickets: can(user, 'support_tickets.manage'),
    canViewSupportReports: can(user, 'support_reports.view'),
    canManageSupportIntegrations: can(user, 'support_integrations.manage'),
    canManageHeadquarters: can(user, 'settings.headquarters.manage'),
    canManageLocations: can(user, 'settings.locations.manage'),
    canManageEquipmentTypes: can(user, 'equipment.create') && can(user, 'equipment.update'),
    canManageUsers: can(user, 'users.update'),
    canManageSystemLogs: can(user, 'system_logs.manage'),
    canViewAuditLogs: can(user, 'audit_logs.view'),
    canViewHeadquarters: can(user, 'settings.headquarters.view'),
    canViewLocations: can(user, 'settings.locations.view'),
    canViewSettings:
      can(user, 'settings.headquarters.view') ||
      can(user, 'settings.locations.view') ||
      (can(user, 'equipment.create') && can(user, 'equipment.update')),
  }
}
