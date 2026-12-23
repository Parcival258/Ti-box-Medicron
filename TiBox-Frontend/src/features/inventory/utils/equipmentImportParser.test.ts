import { describe, expect, it } from 'vitest'
import { readEquipmentImportFile } from './equipmentImportParser'

function csvFile(content: string) {
  return {
    name: 'equipos.csv',
    size: content.length,
    text: async () => content,
  } as File
}

describe('readEquipmentImportFile', () => {
  it('accepts rows without codigo and omits internalCode for auto-generation', async () => {
    const result = await readEquipmentImportFile(
      csvFile('serial;tipo;marca\r\nSN-100;Torre;Dell\r\n'),
      null
    )

    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].payload.serial).toBe('SN-100')
    expect(result.rows[0].payload.type).toBe('Torre')
    expect(result.rows[0].payload.brand).toBe('Dell')
    expect(result.rows[0].payload.internalCode).toBeUndefined()
  })

  it('ignores a legacy codigo column so the backend generates consecutive codes', async () => {
    const result = await readEquipmentImportFile(
      csvFile('codigo;serial;tipo\r\nEQ-OLD-999;SN-101;Torre\r\n'),
      null
    )

    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect('internalCode' in result.rows[0].payload).toBe(false)
  })

  it('rejects rows missing serial or tipo', async () => {
    const result = await readEquipmentImportFile(
      csvFile('serial;tipo\r\n;Torre\r\nSN-102;\r\n'),
      null
    )

    expect(result.rows).toHaveLength(0)
    expect(result.errors).toEqual([
      'Fila 2: serial y tipo son obligatorios.',
      'Fila 3: serial y tipo son obligatorios.',
    ])
  })
})
