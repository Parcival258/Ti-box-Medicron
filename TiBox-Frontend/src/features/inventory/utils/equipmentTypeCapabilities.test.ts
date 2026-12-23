import { describe, expect, it } from 'vitest'
import {
  inferEquipmentTypeCapabilities,
  resolveEquipmentTypeCapabilities,
} from './equipmentTypeCapabilities'

describe('equipmentTypeCapabilities', () => {
  it('infers compute, network-only, and basic capabilities', () => {
    expect(inferEquipmentTypeCapabilities('Torre')).toEqual({
      hasNetworkFields: true,
      hasHardwareFields: true,
    })
    expect(inferEquipmentTypeCapabilities('Portátil')).toEqual({
      hasNetworkFields: true,
      hasHardwareFields: true,
    })
    expect(inferEquipmentTypeCapabilities('Impresora')).toEqual({
      hasNetworkFields: true,
      hasHardwareFields: false,
    })
    expect(inferEquipmentTypeCapabilities('Teclado')).toEqual({
      hasNetworkFields: false,
      hasHardwareFields: false,
    })
    expect(inferEquipmentTypeCapabilities('Cámara web')).toEqual({
      hasNetworkFields: false,
      hasHardwareFields: false,
    })
  })

  it('prefers explicit typeConfigs, handles empty type, and falls back to inference', () => {
    const typeConfigs = [
      { name: 'Teclado', hasNetworkFields: true, hasHardwareFields: false },
      { name: 'Torre', hasNetworkFields: false, hasHardwareFields: true },
    ]

    expect(resolveEquipmentTypeCapabilities('', typeConfigs)).toEqual({
      hasNetworkFields: false,
      hasHardwareFields: false,
    })
    expect(resolveEquipmentTypeCapabilities('teclado', typeConfigs)).toEqual({
      hasNetworkFields: true,
      hasHardwareFields: false,
    })
    expect(resolveEquipmentTypeCapabilities('Torre', typeConfigs)).toEqual({
      hasNetworkFields: false,
      hasHardwareFields: true,
    })
    expect(resolveEquipmentTypeCapabilities('Router', typeConfigs)).toEqual({
      hasNetworkFields: true,
      hasHardwareFields: false,
    })
  })
})
