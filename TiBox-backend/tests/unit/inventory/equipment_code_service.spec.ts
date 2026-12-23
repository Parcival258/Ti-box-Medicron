import {
  computeNextSequenceFromCodes,
  extractEquipmentCodePrefix,
  formatEquipmentCode,
  tryExtractEquipmentCodePrefix,
} from '#services/inventory/equipment_code_service'
import { test } from '@japa/runner'

test.group('EquipmentCodeService helpers', () => {
  test('extracts normalized uppercase 3-character prefixes', ({ assert }) => {
    assert.equal(extractEquipmentCodePrefix('Torre'), 'TOR')
    assert.equal(extractEquipmentCodePrefix('Portátil'), 'POR')
    assert.equal(extractEquipmentCodePrefix('Escáner'), 'ESC')
    assert.equal(extractEquipmentCodePrefix('Teléfono'), 'TEL')
    assert.equal(extractEquipmentCodePrefix('Cámara IP'), 'CAM')
    assert.equal(extractEquipmentCodePrefix('PC'), 'PC')
    assert.equal(extractEquipmentCodePrefix('All-in-One'), 'ALL')
    assert.equal(tryExtractEquipmentCodePrefix('  ---  '), null)
    assert.throws(
      () => extractEquipmentCodePrefix('---'),
      'Equipment type must contain at least one alphanumeric character'
    )
  })

  test('formats ascending sequences with at least 4 zero-padded digits', ({ assert }) => {
    assert.equal(formatEquipmentCode('TOR', 1), 'TOR-0001')
    assert.equal(formatEquipmentCode('TOR', 42), 'TOR-0042')
    assert.equal(formatEquipmentCode('TOR', 9999), 'TOR-9999')
    assert.equal(formatEquipmentCode('TOR', 10000), 'TOR-10000')
  })

  test('computes the next consecutive number without colliding or replacing legacy codes', ({
    assert,
  }) => {
    assert.equal(computeNextSequenceFromCodes('TOR', []), 1)
    assert.equal(computeNextSequenceFromCodes('TOR', ['TOR-0001']), 2)
    assert.equal(computeNextSequenceFromCodes('TOR', ['TOR-0001', 'TOR-0005']), 6)
    assert.equal(computeNextSequenceFromCodes('TOR', ['tor-01', 'TOR-12']), 13)
    assert.equal(computeNextSequenceFromCodes('TOR', ['EQ-TOR-0099', 'MON-0050', 'TORRE-0010']), 1)
    assert.equal(computeNextSequenceFromCodes('TOR', ['TOR-0002', 'TOR-20260101001']), 3)
    assert.equal(computeNextSequenceFromCodes('TOR', ['TOR-9999']), 10000)
  })
})
