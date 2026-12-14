import { ApiError } from '@/shared/services/api'
import { formatApiError } from '@/shared/utils/apiErrorMessage'
import type { User, UserPayload } from '../types'

export type UserForm = {
  department: string
  email: string
  isActive: boolean
  jobTitle: string
  name: string
  password: string
  phone: string
  roleId: string
}

export const emptyUserForm: UserForm = {
  department: '',
  email: '',
  isActive: true,
  jobTitle: '',
  name: '',
  password: '',
  phone: '',
  roleId: '',
}

export function userToForm(user: User): UserForm {
  return {
    department: user.department ?? '',
    email: user.email,
    isActive: user.isActive ?? true,
    jobTitle: user.jobTitle ?? '',
    name: user.name,
    password: '',
    phone: user.phone ?? '',
    roleId: user.role?.id ?? user.roleId ?? '',
  }
}

export function userFormToPayload(form: UserForm): UserPayload {
  return {
    department: optional(form.department),
    email: form.email.trim(),
    isActive: form.isActive,
    jobTitle: optional(form.jobTitle),
    name: form.name.trim(),
    phone: optional(form.phone),
    roleId: optional(form.roleId),
    ...(form.password ? { password: form.password } : {}),
  }
}

function optional(value: string) {
  return value.trim() || undefined
}

export function resolveUserSubmitError(error: unknown): string {
  if (error instanceof ApiError && error.status === 422) {
    const formatted = formatApiError(
      error,
      'Revisa los datos ingresados. La contraseña debe tener mínimo 8 caracteres con al menos una letra y un número.'
    )
    return formatted
  }

  return formatApiError(
    error,
    'No fue posible guardar el usuario. Revisa los datos ingresados o tus permisos.',
    {
      conflictMessage: 'Ya existe un usuario registrado con este correo.',
      forbiddenMessage: 'No tienes permisos para guardar usuarios.',
    }
  )
}
