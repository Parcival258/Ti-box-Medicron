export type ActiveView =
  | 'inventory'
  | 'loans'
  | 'maintenance'
  | 'headquarters'
  | 'settings'
  | 'systemLogs'
  | 'auditLogs'
  | 'users'
  | 'cases'
  | 'alerts'
  | 'support'
  | 'chat'
  | 'info'

export type AuthState = 'checking' | 'authenticated' | 'guest' | 'submitting'
export type LifeSheetState = 'idle' | 'loading' | 'ready' | 'error'
export type LoadState = 'loading' | 'ready' | 'error'
export type ModuleState = 'loading' | 'ready' | 'error'
export type ThemeMode = 'dark' | 'light'
export type InterfaceDensity = 'compact' | 'comfortable' | 'spacious'
export type DashboardStatsSize = 'compact' | 'medium' | 'large'

export type UserPreferences = {
  density: InterfaceDensity
  equipmentPerPage: 10 | 25 | 50 | 100
  notificationsEnabled: boolean
  notificationSoundEnabled: boolean
  reduceMotion: boolean
  dashboardStatsSize: DashboardStatsSize
  showDashboardStats: boolean
  theme: ThemeMode
}
