import { MyCasesPanel } from '../components/MyCasesPanel'
import type { Alert } from '../types'
import type { ModuleState } from '@/shared/types/ui'

type MyCasesPageProps = {
  alerts: Alert[]
  canCreateMaintenance?: boolean
  currentUserId: string | null
  status: ModuleState
  onAddNote: (alertId: string, note: string) => void
  onCreateCorrectiveFromAlert?: (alert: Alert) => Promise<void>
  onDismiss: (alertId: string) => void
  onResolveCase: (alert: Alert) => void
}

export function MyCasesPage(props: MyCasesPageProps) {
  return <MyCasesPanel {...props} />
}
