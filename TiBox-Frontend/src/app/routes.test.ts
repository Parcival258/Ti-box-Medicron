import { describe, expect, it } from 'vitest'
import { equipmentIdFromPath, VIEW_PATHS, viewFromPath } from './routes'

describe('application routes', () => {
  it('maps every workspace path back to its view', () => {
    for (const [view, path] of Object.entries(VIEW_PATHS)) {
      expect(viewFromPath(path)).toBe(view)
    }
  })

  it('accepts a trailing slash, equipment detail paths, and rejects unknown paths', () => {
    expect(viewFromPath('/inventario/')).toBe('inventory')
    expect(viewFromPath('/inventario/eq-123')).toBe('inventory')
    expect(equipmentIdFromPath('/inventario/eq-123')).toBe('eq-123')
    expect(equipmentIdFromPath('/inventario')).toBeNull()
    expect(viewFromPath('/ruta-desconocida')).toBeNull()
  })
})
