import { describe, expect, it } from 'vitest'
import type { User } from '@/features/users/types'
import { buildWorkspacePermissions } from './workspacePermissions'

const admin: User = {
  id: 'user-1',
  email: 'admin@example.com',
  name: 'Admin',
  permissions: [
    'alerts.manage',
    'alerts.view',
    'equipment.create',
    'equipment.update',
    'equipment.view',
    'settings.headquarters.view',
    'audit_logs.view',
    'system_logs.manage',
    'users.update',
    'support_tickets.view',
    'support_tickets.create',
    'support_tickets.manage',
    'support_reports.view',
    'support_integrations.manage',
  ],
  role: { id: 'role-1', name: 'Admin', slug: 'admin' },
}

const basicUser: User = {
  id: 'user-2',
  email: 'user@example.com',
  name: 'Usuario',
  permissions: ['equipment.view', 'failure_reports.view', 'failure_reports.create'],
  role: { id: 'role-2', name: 'Usuario', slug: 'user' },
}

describe('buildWorkspacePermissions', () => {
  it('denies protected actions without a user', () => {
    const permissions = buildWorkspacePermissions(null)

    expect(permissions.canViewAlerts).toBe(false)
    expect(permissions.canManageUsers).toBe(false)
    expect(permissions.canManageSystemLogs).toBe(false)
    expect(permissions.canViewAuditLogs).toBe(false)
    expect(permissions.canViewSettings).toBe(false)
  })

  it('combines role and permissions for administration capabilities', () => {
    const permissions = buildWorkspacePermissions(admin)

    expect(permissions.canManageUsers).toBe(true)
    expect(permissions.canManageSystemLogs).toBe(true)
    expect(permissions.canViewAuditLogs).toBe(true)
    expect(permissions.canManageEquipmentTypes).toBe(true)
    expect(permissions.canViewSettings).toBe(true)
    expect(permissions.canViewSupportTickets).toBe(true)
    expect(permissions.canViewSupportReports).toBe(true)
    expect(permissions.canManageSupportIntegrations).toBe(true)
  })

  it('hides settings and admin views from basic users with only equipment.view', () => {
    const permissions = buildWorkspacePermissions(basicUser)

    expect(permissions.canViewEquipmentLoans).toBe(true)
    expect(permissions.canViewSettings).toBe(false)
    expect(permissions.canManageSystemLogs).toBe(false)
    expect(permissions.canViewAuditLogs).toBe(false)
    expect(permissions.canManageUsers).toBe(false)
    expect(permissions.canViewSupportTickets).toBe(false)
    expect(permissions.canViewSupportReports).toBe(false)
  })
})
