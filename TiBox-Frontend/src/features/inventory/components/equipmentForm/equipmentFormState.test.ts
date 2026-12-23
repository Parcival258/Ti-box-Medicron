import { describe, expect, it } from 'vitest'
import type { Equipment } from '../../types/equipmentCore'
import { equipmentToForm, formToEquipmentPayload } from './equipmentFormState'

describe('equipmentFormState', () => {
  it('preserves existing internalCode in form state for read-only display', () => {
    const equipment: Equipment = {
      id: 'eq-1',
      internalCode: 'EQ-LEGACY-01',
      assetTag: 'ACT-1',
      serial: 'SN-1',
      type: 'Torre',
      brand: 'Dell',
      model: 'OptiPlex',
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

    const form = equipmentToForm(equipment)
    expect(form.internalCode).toBe('EQ-LEGACY-01')

    const payload = formToEquipmentPayload(form)
    expect('internalCode' in payload).toBe(false)
    expect(payload.internalCode).toBeUndefined()
    expect(payload.serial).toBe('SN-1')
    expect(payload.type).toBe('Torre')
  })

  it('omits network and hardware fields when excluded from payload', () => {
    const equipment: Equipment = {
      id: 'eq-2',
      internalCode: 'TOR-0001',
      assetTag: null,
      serial: 'SN-2',
      type: 'Torre',
      brand: 'HP',
      model: 'ProDesk',
      ipAddresses: '10.0.0.5',
      macAddress: 'AA:BB:CC:DD:EE:FF',
      processor: 'Core i7',
      storageType: 'SSD',
      storageCapacityGb: 512,
      ownershipType: 'owned',
      status: 'active',
      headquarter: null,
      location: null,
      currentResponsible: null,
      secondaryResponsible: null,
    }

    const form = equipmentToForm(equipment)
    const basicPayload = formToEquipmentPayload(form, {
      includeHardwareFields: false,
      includeNetworkFields: false,
    })

    expect('ipAddresses' in basicPayload).toBe(false)
    expect('macAddress' in basicPayload).toBe(false)
    expect('processor' in basicPayload).toBe(false)
    expect('storageType' in basicPayload).toBe(false)
    expect('storageCapacityGb' in basicPayload).toBe(false)

    const networkOnlyPayload = formToEquipmentPayload(form, {
      includeHardwareFields: false,
      includeNetworkFields: true,
    })
    expect(networkOnlyPayload.ipAddresses).toBe('10.0.0.5')
    expect(networkOnlyPayload.macAddress).toBe('AA:BB:CC:DD:EE:FF')
    expect('processor' in networkOnlyPayload).toBe(false)
  })
})
