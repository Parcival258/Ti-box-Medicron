import type { ConfirmAction } from '@/app/hooks/useConfirmAction'
import type { EquipmentCatalogs } from '@/features/inventory/types/equipmentCatalogs'
import { ErrorNotice } from '@/shared/ui'
import { useCallback, useEffect, useState } from 'react'
import { SupportCatalogTab } from '../components/SupportCatalogTab'
import { SupportDashboardTab } from '../components/SupportDashboardTab'
import { SupportIntegrationsTab } from '../components/SupportIntegrationsTab'
import { SupportReportsTab } from '../components/SupportReportsTab'
import { SupportTicketsTab } from '../components/SupportTicketsTab'
import { VoiceTicketModal } from '../components/VoiceTicketModal'
import {
  confirmSupportTicket,
  createSupportTicket,
  deleteSupportTicket,
  escalateSupportTicket,
  getSupportCategories,
  getSupportDashboard,
  getSupportReport,
  getSupportTickets,
  updateSupportTicket,
} from '../services/supportService'
import type {
  SupportCategory,
  SupportDashboardResponse,
  SupportReportQuery,
  SupportReportResponse,
  SupportTicket,
  SupportTicketFilters,
  SupportTicketPayload,
  SupportTicketsPage,
} from '../types'

type SupportTab = 'dashboard' | 'tickets' | 'reports' | 'catalog' | 'integrations'

type SupportPageProps = {
  canCreate: boolean
  canManage: boolean
  canManageIntegrations: boolean
  canViewReports: boolean
  canViewTickets: boolean
  catalogs: EquipmentCatalogs | null
  requestConfirmation: (action: ConfirmAction) => void
  showSuccess: (message: string, subText?: string) => void
}

function defaultQuarter() {
  return Math.ceil((new Date().getMonth() + 1) / 3)
}

export function SupportPage({
  canCreate,
  canManage,
  canManageIntegrations,
  canViewReports,
  canViewTickets,
  catalogs,
  requestConfirmation,
  showSuccess,
}: SupportPageProps) {
  const initialTab: SupportTab = canViewReports ? 'dashboard' : 'tickets'
  const [activeTab, setActiveTab] = useState<SupportTab>(initialTab)
  const [categories, setCategories] = useState<SupportCategory[]>([])
  const [error, setError] = useState<string | null>(null)

  // Dashboard state
  const [dashDays, setDashDays] = useState(30)
  const [dashHeadquarterId, setDashHeadquarterId] = useState('')
  const [dashboard, setDashboard] = useState<SupportDashboardResponse | null>(null)
  const [loadingDashboard, setLoadingDashboard] = useState(false)

  // Tickets state
  const [ticketFilters, setTicketFilters] = useState<SupportTicketFilters>({ page: 1, perPage: 20 })
  const [ticketsPage, setTicketsPage] = useState<SupportTicketsPage | null>(null)
  const [loadingTickets, setLoadingTickets] = useState(false)

  // Reports state
  const [reportQuery, setReportQuery] = useState<SupportReportQuery>({
    periodType: 'quarter',
    year: new Date().getFullYear(),
    quarter: defaultQuarter(),
  })
  const [report, setReport] = useState<SupportReportResponse | null>(null)
  const [loadingReport, setLoadingReport] = useState(false)

  // Voice modal
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const data = await getSupportCategories(activeTab === 'catalog')
      setCategories(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las categorías')
    }
  }, [activeTab])

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true)
    try {
      const data = await getSupportDashboard({
        days: dashDays,
        headquarterId: dashHeadquarterId || undefined,
      })
      setDashboard(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard de soporte')
    } finally {
      setLoadingDashboard(false)
    }
  }, [dashDays, dashHeadquarterId])

  const loadTickets = useCallback(async () => {
    if (!canViewTickets) return
    setLoadingTickets(true)
    try {
      const data = await getSupportTickets(ticketFilters)
      setTicketsPage(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los casos de soporte')
    } finally {
      setLoadingTickets(false)
    }
  }, [canViewTickets, ticketFilters])

  const loadReport = useCallback(async () => {
    if (!canViewReports) return
    setLoadingReport(true)
    try {
      const data = await getSupportReport(reportQuery)
      setReport(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el informe de soporte')
    } finally {
      setLoadingReport(false)
    }
  }, [canViewReports, reportQuery])

  useEffect(() => {
    let active = true
    getSupportCategories(activeTab === 'catalog')
      .then((data) => {
        if (active) setCategories(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar las categorías')
        }
      })
    return () => {
      active = false
    }
  }, [activeTab])

  useEffect(() => {
    if (activeTab !== 'dashboard') return
    let active = true
    Promise.resolve()
      .then(() => {
        if (active) setLoadingDashboard(true)
        return getSupportDashboard({
          days: dashDays,
          headquarterId: dashHeadquarterId || undefined,
        })
      })
      .then((data) => {
        if (active) setDashboard(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard de soporte')
        }
      })
      .finally(() => {
        if (active) setLoadingDashboard(false)
      })
    return () => {
      active = false
    }
  }, [activeTab, dashDays, dashHeadquarterId])

  useEffect(() => {
    if (activeTab !== 'tickets' || !canViewTickets) return
    let active = true
    Promise.resolve()
      .then(() => {
        if (active) setLoadingTickets(true)
        return getSupportTickets(ticketFilters)
      })
      .then((data) => {
        if (active) setTicketsPage(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudieron cargar los casos de soporte')
        }
      })
      .finally(() => {
        if (active) setLoadingTickets(false)
      })
    return () => {
      active = false
    }
  }, [activeTab, canViewTickets, ticketFilters])

  useEffect(() => {
    if (activeTab !== 'reports' || !canViewReports) return
    let active = true
    Promise.resolve()
      .then(() => {
        if (active) setLoadingReport(true)
        return getSupportReport(reportQuery)
      })
      .then((data) => {
        if (active) setReport(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo generar el informe de soporte')
        }
      })
      .finally(() => {
        if (active) setLoadingReport(false)
      })
    return () => {
      active = false
    }
  }, [activeTab, canViewReports, reportQuery])

  async function refreshAllData() {
    await Promise.all([loadDashboard(), loadTickets(), loadReport()])
  }

  async function handleSaveTicket(payload: SupportTicketPayload, existingId?: string) {
    if (existingId) {
      await updateSupportTicket(existingId, payload)
      showSuccess('Caso actualizado')
    } else {
      await createSupportTicket(payload)
      showSuccess('Caso registrado')
    }
    await refreshAllData()
  }

  async function handleConfirmDraft(
    ticketId: string,
    payload: Partial<SupportTicketPayload> & { status: 'resolved' | 'open' }
  ) {
    await confirmSupportTicket(ticketId, payload)
    showSuccess(payload.status === 'resolved' ? 'Caso confirmado y cerrado' : 'Caso guardado abierto')
    await refreshAllData()
  }

  function handleDeleteTicket(ticket: SupportTicket) {
    requestConfirmation({
      title: 'Descartar caso',
      message: `Se descartará el caso #${ticket.ticketNumber} (${ticket.title}).`,
      confirmLabel: 'Descartar',
      onConfirm: async () => {
        await deleteSupportTicket(ticket.id)
        showSuccess('Caso descartado')
        await refreshAllData()
      },
    })
  }

  async function handleEscalateTicket(ticket: SupportTicket) {
    const result = await escalateSupportTicket(ticket.id)
    showSuccess(
      result.alreadyEscalated
        ? 'El caso ya tenía un reporte de falla vinculado'
        : 'Reporte de falla creado en el inventario del equipo'
    )
    await refreshAllData()
  }

  const draftBadgeCount = ticketsPage?.draftCount ?? dashboard?.summary.draftTickets ?? 0

  const tabs: Array<{ id: SupportTab; label: string; badge?: number; visible: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', visible: canViewTickets || canViewReports },
    { id: 'tickets', label: 'Casos y Borradores', badge: draftBadgeCount, visible: canViewTickets },
    { id: 'reports', label: 'Informes Trimestrales / Anuales', visible: canViewReports },
    { id: 'catalog', label: 'Catálogo', visible: canViewTickets },
    { id: 'integrations', label: 'IA y Telegram', visible: canCreate || canManageIntegrations },
  ]

  return (
    <section className="flex-1 space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Secciones de soporte">
          {tabs
            .filter((t) => t.visible)
            .map((tab) => (
              <button
                key={tab.id}
                aria-selected={activeTab === tab.id}
                className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition ${
                  activeTab === tab.id
                    ? 'border-cyan-500 bg-cyan-950/40 text-cyan-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
                role="tab"
                type="button"
                onClick={() => setActiveTab(tab.id)}
              >
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            ))}
        </div>
      </div>

      {error && <ErrorNotice message={error} onClose={() => setError(null)} />}

      {activeTab === 'dashboard' && (
        <SupportDashboardTab
          catalogs={catalogs}
          dashboard={dashboard}
          days={dashDays}
          headquarterId={dashHeadquarterId}
          loading={loadingDashboard}
          onChangeDays={setDashDays}
          onChangeHeadquarter={setDashHeadquarterId}
          onOpenDrafts={() => {
            setTicketFilters((curr) => ({ ...curr, status: 'draft', page: 1 }))
            setActiveTab('tickets')
          }}
          onOpenReports={() => setActiveTab('reports')}
          onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
        />
      )}

      {activeTab === 'tickets' && (
        <SupportTicketsTab
          canCreate={canCreate}
          canManage={canManage}
          catalogs={catalogs}
          categories={categories}
          filters={ticketFilters}
          loading={loadingTickets}
          ticketsPage={ticketsPage}
          onChangeFilters={setTicketFilters}
          onConfirmDraft={handleConfirmDraft}
          onDeleteTicket={handleDeleteTicket}
          onEscalateTicket={handleEscalateTicket}
          onOpenVoiceModal={() => setIsVoiceModalOpen(true)}
          onSaveTicket={handleSaveTicket}
        />
      )}

      {activeTab === 'reports' && (
        <SupportReportsTab
          catalogs={catalogs}
          categories={categories}
          loading={loadingReport}
          query={reportQuery}
          report={report}
          onChangeQuery={setReportQuery}
        />
      )}

      {activeTab === 'catalog' && (
        <SupportCatalogTab
          canManage={canManage}
          categories={categories}
          onRefresh={loadCategories}
        />
      )}

      {activeTab === 'integrations' && (
        <SupportIntegrationsTab canManageIntegrations={canManageIntegrations} />
      )}

      <VoiceTicketModal
        catalogs={catalogs}
        categories={categories}
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        onCompleted={(msg) => {
          showSuccess(msg)
          void refreshAllData()
        }}
      />
    </section>
  )
}
