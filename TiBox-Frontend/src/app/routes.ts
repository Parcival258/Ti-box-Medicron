import type { ActiveView } from '@/shared/types/ui'

export const VIEW_PATHS: Record<ActiveView, string> = {
  inventory: '/inventario',
  loans: '/prestamos',
  maintenance: '/mantenimiento',
  headquarters: '/sedes-y-tipos',
  settings: '/configuracion',
  systemLogs: '/logs-del-sistema',
  auditLogs: '/auditoria',
  users: '/usuarios',
  cases: '/mis-casos',
  alerts: '/alertas',
  support: '/soporte',
  chat: '/chat',
  info: '/info',
}

export function viewFromPath(pathname: string): ActiveView | null {
  const normalizedPath = pathname !== '/' ? pathname.replace(/\/$/, '') : pathname

  if (normalizedPath.startsWith(`${VIEW_PATHS.inventory}/`)) {
    return 'inventory'
  }

  const entry = Object.entries(VIEW_PATHS).find(([, path]) => path === normalizedPath)
  return (entry?.[0] as ActiveView | undefined) ?? null
}

export function equipmentIdFromPath(pathname: string): string | null {
  const normalizedPath = pathname !== '/' ? pathname.replace(/\/$/, '') : pathname
  const prefix = `${VIEW_PATHS.inventory}/`

  if (!normalizedPath.startsWith(prefix)) {
    return null
  }

  const equipmentId = normalizedPath.slice(prefix.length)
  return equipmentId && !equipmentId.includes('/') ? equipmentId : null
}
