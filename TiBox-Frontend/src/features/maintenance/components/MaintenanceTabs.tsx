export type MaintenanceTab = 'processes' | 'groups' | 'schedule'

type MaintenanceTabsProps = {
  activeTab: MaintenanceTab
  groupsCount: number
  onChange: (tab: MaintenanceTab) => void
  openSchedulesCount: number
  recordsCount: number
}

export function MaintenanceTabs({
  activeTab,
  groupsCount,
  onChange,
  openSchedulesCount,
  recordsCount,
}: MaintenanceTabsProps) {
  const tabs: Array<{ count: number; key: MaintenanceTab; label: string }> = [
    { count: recordsCount, key: 'processes', label: 'Procesos' },
    { count: groupsCount, key: 'groups', label: 'Grupos de equipos' },
    { count: openSchedulesCount, key: 'schedule', label: 'Programacion' },
  ]

  return (
    <div className="grid gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2 md:grid-cols-3">
      {tabs.map((tab) => (
        <button
          className={`flex items-center justify-between rounded-md border px-4 py-3 text-left text-sm transition ${
            activeTab === tab.key
              ? 'border-cyan-600 bg-cyan-500/10 text-cyan-100'
              : 'border-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-950'
          }`}
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
        >
          <span className="font-medium">{tab.label}</span>
          <span className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-400">
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  )
}
