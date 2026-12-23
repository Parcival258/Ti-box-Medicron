import { inferEquipmentTypeCapabilities } from '#services/inventory/equipment_type_capabilities'
import { test } from '@japa/runner'

test.group('inferEquipmentTypeCapabilities', () => {
  test('enables both network and hardware fields for computing equipment', ({ assert }) => {
    for (const typeName of ['Torre', 'Portátil', 'Desktop', 'Laptop', 'Servidor', 'Tablet']) {
      assert.deepEqual(
        inferEquipmentTypeCapabilities(typeName),
        { hasNetworkFields: true, hasHardwareFields: true },
        `Expected compute capabilities for ${typeName}`
      )
    }

    assert.deepEqual(inferEquipmentTypeCapabilities('All-in-One'), {
      hasNetworkFields: true,
      hasHardwareFields: true,
    })
    assert.deepEqual(inferEquipmentTypeCapabilities('MacBook Pro'), {
      hasNetworkFields: true,
      hasHardwareFields: true,
    })
  })

  test('enables only network fields for network devices', ({ assert }) => {
    for (const typeName of ['Impresora', 'Router', 'Switch', 'Teléfono IP', 'Cámara IP']) {
      assert.deepEqual(
        inferEquipmentTypeCapabilities(typeName),
        { hasNetworkFields: true, hasHardwareFields: false },
        `Expected network-only capabilities for ${typeName}`
      )
    }
  })

  test('disables technical fields for peripherals and avoids false substring matches', ({
    assert,
  }) => {
    for (const typeName of [
      'Teclado',
      'Mouse',
      'Monitor',
      'Webcam',
      'Cámara web',
      'UPS',
      'Proyector',
      'Escáner',
      'Almacén',
      'Maquina',
    ]) {
      assert.deepEqual(
        inferEquipmentTypeCapabilities(typeName),
        { hasNetworkFields: false, hasHardwareFields: false },
        `Expected no technical fields for ${typeName}`
      )
    }
  })
})
