import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as supportService from '../services/supportService'
import type {
  SupportCategory,
  SupportDashboardResponse,
  SupportReportResponse,
  SupportTicketsPage,
} from '../types'
import { SupportPage } from './SupportPage'

vi.mock('../services/supportService', async () => {
  const actual = await vi.importActual<typeof import('../services/supportService')>(
    '../services/supportService'
  )
  return {
    ...actual,
    getSupportCategories: vi.fn(),
    getSupportDashboard: vi.fn(),
    getSupportTickets: vi.fn(),
    getSupportReport: vi.fn(),
    confirmSupportTicket: vi.fn(),
  }
})

const mockCategories: SupportCategory[] = [
  {
    id: 'cat-1',
    name: 'Impresoras',
    slug: 'impresoras',
    description: null,
    color: 'cyan',
    isActive: true,
    sortOrder: 1,
    subtypes: [
      {
        id: 'sub-1',
        categoryId: 'cat-1',
        name: 'Atasco de papel',
        slug: 'atasco-de-papel',
        description: null,
        defaultPriority: 'medium',
        isActive: true,
        sortOrder: 1,
      },
    ],
  },
]

const mockDashboard: SupportDashboardResponse = {
  range: { from: '2026-11-11', to: '2026-12-11', label: 'Últimos 30 días' },
  summary: {
    totalTickets: 28,
    resolvedTickets: 25,
    openTickets: 3,
    draftTickets: 1,
    escalatedTickets: 1,
    resolutionRate: 89.3,
    avgResolutionMinutes: 18.5,
    medianResolutionMinutes: 15,
    totalHoursInvested: 8.6,
    weeklyAverageTickets: 7,
    previousPeriodTotal: 20,
    volumeDeltaPercent: 40,
    avgTimeDeltaPercent: -10,
  },
  weeklyTrend: [
    { weekKey: '2026-W48', weekStart: '2026-11-23', weekLabel: 'Sem 48 (23/11)', total: 12, resolved: 11, avgMinutes: 16 },
    { weekKey: '2026-W49', weekStart: '2026-11-30', weekLabel: 'Sem 49 (30/11)', total: 16, resolved: 14, avgMinutes: 20 },
  ],
  monthlyTrend: [
    { monthKey: '2026-11', monthLabel: 'Nov 2026', total: 12, resolved: 11, avgMinutes: 16 },
    { monthKey: '2026-12', monthLabel: 'Dic 2026', total: 16, resolved: 14, avgMinutes: 20 },
  ],
  byDayOfWeek: [{ dayIndex: 1, dayLabel: 'Lunes', count: 8 }],
  byCategory: [
    {
      categoryId: 'cat-1',
      name: 'Impresoras',
      color: 'cyan',
      count: 23,
      percentage: 82.1,
      avgMinutes: 17,
      subtypes: [
        { subtypeId: 'sub-1', name: 'Atasco de papel', count: 14, percentage: 50, avgMinutes: 12 },
      ],
    },
  ],
  topSubtypes: [
    {
      subtypeId: 'sub-2',
      name: 'Olvido de contraseña de equipo',
      categoryName: 'Accesos y contraseñas',
      count: 5,
      percentage: 17.9,
      avgMinutes: 8,
    },
  ],
  byHeadquarter: [{ headquarterId: 'hq-1', name: 'Sede Norte', count: 28, percentage: 100, avgMinutes: 18.5 }],
  byTechnician: [{ userId: 'u-1', name: 'Carlos TI', count: 28, resolved: 25, resolutionRate: 89.3, totalMinutes: 518, avgMinutes: 18.5 }],
  bySource: [{ source: 'voice_pwa', label: 'Voz en TiBox (PWA)', count: 20, percentage: 71.4 }],
  byPriority: [{ priority: 'medium', label: 'Media', count: 28, percentage: 100 }],
  recurringEquipment: [],
  recurringLocations: [],
  draftTickets: [],
  recentTickets: [],
}

const mockTicketsPage: SupportTicketsPage = {
  data: [
    {
      id: 'tk-draft-1',
      ticketNumber: 101,
      title: 'Impresora térmica en facturación',
      problemSummary: 'No imprimía recibos',
      resolutionSummary: 'Reinstalación de driver',
      categoryId: 'cat-1',
      subtypeId: 'sub-1',
      priority: 'medium',
      status: 'draft',
      source: 'voice_pwa',
      headquarterId: null,
      locationId: null,
      equipmentId: null,
      failureReportId: null,
      maintenanceRecordId: null,
      requesterUserId: null,
      requesterName: null,
      handledBy: 'u-1',
      createdBy: 'u-1',
      durationMinutes: 15,
      occurredAt: '2026-12-11T10:00:00.000Z',
      resolvedAt: null,
      rawTranscript: 'Destrabé e instalé driver de impresora en facturación',
      aiProvider: 'gemini:gemini-3.5-flash-lite',
      aiConfidence: 0.92,
      aiExtractedPayload: null,
      audioFilePath: null,
      audioFileName: null,
      audioMimeType: null,
      telegramChatId: null,
      createdAt: '2026-12-11T10:00:00.000Z',
      updatedAt: '2026-12-11T10:00:00.000Z',
      category: { id: 'cat-1', name: 'Impresoras', slug: 'impresoras', color: 'cyan' },
      subtype: { id: 'sub-1', name: 'Atasco de papel', slug: 'atasco-de-papel' },
    },
  ],
  meta: {
    total: 1,
    perPage: 20,
    currentPage: 1,
    lastPage: 1,
  },
  draftCount: 1,
}

const mockReport: SupportReportResponse = {
  period: {
    type: 'quarter',
    label: 'Trimestre Q4 2026 (octubre - diciembre)',
    from: '2026-10-01',
    to: '2026-12-31',
    previousFrom: '2026-07-01',
    previousTo: '2026-09-30',
  },
  ...mockDashboard,
  highlights: [
    '23 casos de Impresoras (82.1% del total, 17 min promedio)',
    '5 casos de Olvido de contraseña de equipo (Accesos y contraseñas)',
  ],
  deterministicSummary: 'Durante Trimestre Q4 2026 se atendieron 28 casos de soporte técnico.',
  tickets: [],
}

describe('SupportPage', () => {
  beforeEach(() => {
    vi.mocked(supportService.getSupportCategories).mockResolvedValue(mockCategories)
    vi.mocked(supportService.getSupportDashboard).mockResolvedValue(mockDashboard)
    vi.mocked(supportService.getSupportTickets).mockResolvedValue(mockTicketsPage)
    vi.mocked(supportService.getSupportReport).mockResolvedValue(mockReport)
    vi.mocked(supportService.confirmSupportTicket).mockResolvedValue({
      ...mockTicketsPage.data[0],
      status: 'resolved',
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders dashboard KPIs, navigates to reports and confirms voice drafts', async () => {
    const showSuccess = vi.fn()

    render(
      <SupportPage
        canCreate
        canManage
        canManageIntegrations
        canViewReports
        canViewTickets
        catalogs={null}
        requestConfirmation={vi.fn()}
        showSuccess={showSuccess}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('28')).toBeInTheDocument()
    })
    expect(screen.getByText('Olvido de contraseña de equipo')).toBeInTheDocument()
    expect(screen.getByText('5 casos')).toBeInTheDocument()

    // Switch to Reports tab
    fireEvent.click(screen.getByRole('tab', { name: /Informes Trimestrales/i }))
    await waitFor(() => {
      expect(screen.getByText('Trimestre Q4 2026 (octubre - diciembre)')).toBeInTheDocument()
    })
    expect(screen.getByText(/23 casos de Impresoras/i)).toBeInTheDocument()

    // Switch to Tickets & Drafts tab and confirm draft in 1 tap
    fireEvent.click(screen.getByRole('tab', { name: /Casos y Borradores/i }))
    await waitFor(() => {
      expect(screen.getByText(/Bandeja de borradores por voz/i)).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /Confirmar y cerrar/i }))
    await waitFor(() => {
      expect(supportService.confirmSupportTicket).toHaveBeenCalledWith('tk-draft-1', {
        status: 'resolved',
      })
    })
    expect(showSuccess).toHaveBeenCalledWith('Caso confirmado y cerrado')
  })
})
