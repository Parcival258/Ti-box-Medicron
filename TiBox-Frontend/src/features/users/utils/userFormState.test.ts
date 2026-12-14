import { describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/services/api'
import { emptyUserForm, resolveUserSubmitError, userFormToPayload } from './userFormState'

describe('userFormState', () => {
  it('trims required fields and omits blank optional fields from payload', () => {
    const payload = userFormToPayload({
      ...emptyUserForm,
      department: '   ',
      email: '  ana@empresa.com  ',
      name: '  Ana Maria  ',
      password: 'Password1',
      phone: '',
      roleId: '',
    })

    expect(payload).toEqual({
      department: undefined,
      email: 'ana@empresa.com',
      isActive: true,
      jobTitle: undefined,
      name: 'Ana Maria',
      password: 'Password1',
      phone: undefined,
      roleId: undefined,
    })
  })

  it('formats 409, 403, 422 VineJS errors, and fallback messages clearly', () => {
    expect(resolveUserSubmitError(new ApiError(409, 'Email already exists'))).toBe(
      'Ya existe un usuario registrado con este correo.'
    )

    expect(resolveUserSubmitError(new ApiError(403, 'Forbidden'))).toBe(
      'No tienes permisos para guardar usuarios.'
    )

    expect(
      resolveUserSubmitError(
        new ApiError(422, 'La contraseña debe incluir al menos una letra y un número.', {
          errors: [
            { field: 'password', message: 'La contraseña debe tener al menos 8 caracteres.' },
            {
              field: 'password',
              message: 'La contraseña debe incluir al menos una letra y un número.',
            },
            { field: 'password', message: 'La contraseña debe tener al menos 8 caracteres.' },
          ],
        })
      )
    ).toBe(
      'La contraseña debe tener al menos 8 caracteres. La contraseña debe incluir al menos una letra y un número.'
    )

    expect(resolveUserSubmitError(new Error('Network down'))).toBe(
      'No fue posible guardar el usuario. Revisa los datos ingresados o tus permisos.'
    )
  })
})
