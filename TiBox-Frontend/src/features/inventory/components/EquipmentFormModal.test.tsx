import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { EquipmentCatalogs } from '../types/equipmentCatalogs'
import type { Equipment } from '../types/equipmentCore'
import { EquipmentFormModal } from './EquipmentFormModal'

vi.mock('../services/equipmentQuery', () => ({
  getNextEquipmentCode: vi.fn().mockResolvedValue({
    code: 'TOR-0001',
    nextNumber: 1,
    prefix: 'TOR',
  }),
}))

const catalogs: EquipmentCatalogs = {
  statuses: ['active', 'inactive'],
  ownershipTypes: ['owned', 'leased'],
  types: ['Impresora', 'Teclado', 'Torre'],
  typeConfigs: [
    { name: 'Impresora', hasNetworkFields: true, hasHardwareFields: false },
    { name: 'Teclado', hasNetworkFields: false, hasHardwareFields: false },
    { name: 'Torre', hasNetworkFields: true, hasHardwareFields: true },
  ],
  brands: ['Dell'],
  headquarters: [],
  locations: [],
  responsibles: [],
  technicians: [],
}

const baseEquipment: Equipment = {
  id: 'eq-kb-1',
  internalCode: 'TEC-0001',
  assetTag: null,
  serial: 'SN-KB-1',
  type: 'Teclado',
  brand: 'Logitech',
  model: 'K120',
  ipAddresses: null,
  macAddress: null,
  processor: null,
  storageType: null,
  storageCapacityGb: null,
  ownershipType: 'owned',
  status: 'active',
  headquarter: null,
  location: null,
  currentResponsible: null,
  secondaryResponsible: null,
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('EquipmentFormModal technical fields visibility', () => {
  it('shows fields by type and omits hidden stale values on submit', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const onClose = vi.fn()

    render(
      <EquipmentFormModal
        catalogs={catalogs}
        equipment={null}
        isOpen
        mode="create"
        onClose={onClose}
        onSubmit={onSubmit}
      />
    )

    const typeSelect = screen.getByLabelText('Tipo')

    expect(screen.queryByLabelText('IP(s)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Procesador')).not.toBeInTheDocument()

    fireEvent.change(typeSelect, { target: { value: 'Torre' } })
    expect(screen.getByLabelText('IP(s)')).toBeInTheDocument()
    expect(screen.getByLabelText('MAC')).toBeInTheDocument()
    expect(screen.getByLabelText('Procesador')).toBeInTheDocument()
    expect(screen.getByLabelText('Tipo almacenamiento')).toBeInTheDocument()
    expect(screen.getByLabelText('Capacidad GB')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('IP(s)'), { target: { value: '192.168.1.50' } })
    fireEvent.change(screen.getByLabelText('Procesador'), { target: { value: 'Intel i7' } })

    fireEvent.change(typeSelect, { target: { value: 'Impresora' } })
    expect(screen.getByLabelText('IP(s)')).toBeInTheDocument()
    expect(screen.getByLabelText('MAC')).toBeInTheDocument()
    expect(screen.queryByLabelText('Procesador')).not.toBeInTheDocument()

    fireEvent.change(typeSelect, { target: { value: 'Teclado' } })
    expect(screen.queryByLabelText('IP(s)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('MAC')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Procesador')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Serial'), { target: { value: 'SN-KB-100' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    const payload = onSubmit.mock.calls[0][0] as Record<string, unknown>
    expect(payload.type).toBe('Teclado')
    expect(payload.serial).toBe('SN-KB-100')
    expect('ipAddresses' in payload).toBe(false)
    expect('macAddress' in payload).toBe(false)
    expect('processor' in payload).toBe(false)
    expect('storageType' in payload).toBe(false)
    expect('storageCapacityGb' in payload).toBe(false)
  })

  it('hides technical fields on edit when empty, and keeps them visible when data exists', () => {
    const { rerender } = render(
      <EquipmentFormModal
        catalogs={catalogs}
        equipment={baseEquipment}
        isOpen
        mode="edit"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />
    )

    expect(screen.queryByLabelText('IP(s)')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Procesador')).not.toBeInTheDocument()

    rerender(
      <EquipmentFormModal
        catalogs={catalogs}
        equipment={{ ...baseEquipment, id: 'eq-kb-2', ipAddresses: '10.0.0.9' }}
        isOpen
        mode="edit"
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />
    )

    expect(screen.getByLabelText('IP(s)')).toHaveValue('10.0.0.9')
    expect(screen.queryByLabelText('Procesador')).not.toBeInTheDocument()
  })
})
