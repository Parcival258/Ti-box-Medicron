import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/services/api'
import { formatApiError } from './apiErrorMessage'

describe('formatApiError', () => {
  it('formats VineJS array validation errors', () => {
    const error = new ApiError(422, 'El campo código interno debe tener al menos 2 caracteres.', {
      errors: [
        {
          field: 'internalCode',
          message: 'El campo código interno debe tener al menos 2 caracteres.',
        },
        {
          field: 'serial',
          message: 'El campo serial debe tener al menos 2 caracteres.',
        },
      ],
    })

    expect(formatApiError(error, 'Error genérico')).toBe(
      'El campo código interno debe tener al menos 2 caracteres. El campo serial debe tener al menos 2 caracteres.'
    )
  })

  it('extracts and translates domain dictionary errors', () => {
    const error = new ApiError(422, 'Equipment validation failed', {
      errors: {
        serial: ['Serial already exists'],
        leaseProvider: ['Lease provider is required when equipment is leased'],
      },
    })

    expect(formatApiError(error, 'Error genérico')).toBe(
      'Ya existe un equipo registrado con ese serial. El proveedor de arriendo es obligatorio cuando el equipo es arrendado.'
    )
  })

  it('translates 409 conflicts and supports conflict override', () => {
    expect(
      formatApiError(new ApiError(409, 'Equipment already has an active loan'), 'Error genérico')
    ).toBe('El equipo ya tiene un préstamo activo.')

    expect(
      formatApiError(new ApiError(409, 'Duplicate'), 'Error genérico', {
        conflictMessage: 'Ya existe un tipo de equipo con ese nombre.',
      })
    ).toBe('Ya existe un tipo de equipo con ese nombre.')
  })

  it('returns permission message on 403 and fallback on unknown errors', () => {
    expect(formatApiError(new ApiError(403, 'Forbidden'), 'Error genérico')).toBe(
      'No tienes permisos para realizar esta acción.'
    )
    expect(formatApiError(new Error('Unexpected'), 'Error genérico')).toBe('Error genérico')
  })
})
