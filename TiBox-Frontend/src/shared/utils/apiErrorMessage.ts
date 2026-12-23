import { ApiError } from '@/shared/services/api'

type FormatApiErrorOptions = {
  conflictMessage?: string
  forbiddenMessage?: string
}

const DOMAIN_MESSAGE_TRANSLATIONS: Record<string, string> = {
  'A user or borrower name is required': 'Debes indicar un usuario existente o un nombre libre.',
  'Asset tag already exists': 'Ya existe un equipo registrado con esa placa de inventario.',
  'Attachment could not be stored': 'No fue posible almacenar el archivo adjunto.',
  'Attachment not found': 'No se encontró el archivo adjunto.',
  'Closed or cancelled maintenance processes cannot be modified':
    'Los procesos de mantenimiento cerrados o cancelados no pueden modificarse.',
  'Closure date cannot be earlier than performed date':
    'La fecha de cierre no puede ser anterior a la fecha realizada.',
  'Closure date cannot be earlier than reception date':
    'La fecha de cierre no puede ser anterior a la fecha de recepción.',
  'Email already exists': 'Ya existe un usuario registrado con este correo.',
  'Equipment already has an active assignment': 'El equipo ya tiene una asignación activa.',
  'Equipment already has an active loan': 'El equipo ya tiene un préstamo activo.',
  'Equipment does not exist': 'El equipo seleccionado no existe.',
  'Equipment group does not exist': 'El grupo de equipos seleccionado no existe.',
  'Equipment has no active assignment': 'El equipo no tiene una asignación activa para devolver.',
  'Equipment not found': 'No se encontró el equipo seleccionado.',
  'Equipment not found or unavailable': 'El equipo no existe o no está disponible.',
  'Equipment type must contain at least one alphanumeric character':
    'El tipo de equipo debe contener al menos un carácter alfanumérico para generar el código.',
  'Failure report does not exist': 'El reporte de falla seleccionado no existe.',
  'Frequency months must be at least 1': 'La frecuencia en meses debe ser al menos 1.',
  'Headquarter does not exist': 'La sede seleccionada no existe.',
  'Internal code already exists': 'Ya existe un equipo registrado con ese código interno.',
  'Lease contract number is required when equipment is leased':
    'El número de contrato es obligatorio cuando el equipo es arrendado.',
  'Lease end date is required when equipment is leased':
    'La fecha de fin de arriendo es obligatoria cuando el equipo es arrendado.',
  'Lease provider is required when equipment is leased':
    'El proveedor de arriendo es obligatorio cuando el equipo es arrendado.',
  'Loan already returned': 'Este préstamo ya fue devuelto.',
  'Loan not found': 'No se encontró el préstamo.',
  'Loan request is not pending': 'La solicitud de préstamo ya no está pendiente.',
  'Location does not belong to selected headquarter':
    'La ubicación seleccionada no pertenece a la sede elegida.',
  'Location does not exist': 'La ubicación seleccionada no existe.',
  'Maintenance record does not exist': 'El registro de mantenimiento no existe.',
  'Maintenance schedule does not exist': 'La programación de mantenimiento no existe.',
  'Only active loans can be returned': 'Solo se pueden devolver préstamos activos.',
  'Performed date cannot be earlier than reception date':
    'La fecha realizada no puede ser anterior a la fecha de recepción.',
  'Primary responsible does not exist': 'El responsable principal no existe o está inactivo.',
  'Retired equipment cannot be scheduled for maintenance':
    'No se puede programar mantenimiento para un equipo retirado.',
  'Secondary responsible does not exist': 'El responsable secundario no existe o está inactivo.',
  'Serial already exists': 'Ya existe un equipo registrado con ese serial.',
  'Type name already exists': 'Ya existe un tipo de equipo con ese nombre.',
  'User already has a pending loan request': 'Ya tienes una solicitud de préstamo pendiente.',
  'User not found or inactive': 'El usuario seleccionado no existe o está inactivo.',
}

const GENERIC_ENVELOPE_MESSAGES = new Set([
  'Equipment validation failed',
  'Equipment group validation failed',
  'Failure report validation failed',
  'Maintenance record validation failed',
  'Maintenance schedule validation failed',
  'Validation failure',
])

function translateMessage(message: string): string {
  const trimmed = message.trim()
  return DOMAIN_MESSAGE_TRANSLATIONS[trimmed] ?? trimmed
}

function extractValidationMessages(details: unknown): string[] {
  if (!details || typeof details !== 'object' || !('errors' in details) || !details.errors) {
    return []
  }

  const seen = new Set<string>()
  const { errors } = details

  if (Array.isArray(errors)) {
    for (const item of errors) {
      if (item && typeof item === 'object' && 'message' in item && typeof item.message === 'string') {
        const translated = translateMessage(item.message)
        if (translated) {
          seen.add(translated)
        }
      }
    }
    return Array.from(seen)
  }

  if (typeof errors === 'object') {
    for (const value of Object.values(errors)) {
      const items = Array.isArray(value) ? value : [value]
      for (const item of items) {
        if (typeof item === 'string' && item.trim()) {
          seen.add(translateMessage(item))
        }
      }
    }
  }

  return Array.from(seen)
}

/**
 * Formats API errors (VineJS 422 arrays, service dictionary errors, conflicts, and permissions)
 * into a concise user-facing Spanish message.
 */
export function formatApiError(
  error: unknown,
  fallback: string,
  options?: FormatApiErrorOptions
): string {
  if (!(error instanceof ApiError)) {
    return fallback
  }

  if (error.status === 403) {
    return options?.forbiddenMessage ?? 'No tienes permisos para realizar esta acción.'
  }

  if (error.status === 409) {
    if (options?.conflictMessage) {
      return options.conflictMessage
    }
    if (error.message && !error.message.startsWith('HTTP ')) {
      return translateMessage(error.message)
    }
    return fallback
  }

  const extracted = extractValidationMessages(error.details)
  if (extracted.length > 0) {
    return extracted.join(' ')
  }

  if (
    error.message &&
    !error.message.startsWith('HTTP ') &&
    !GENERIC_ENVELOPE_MESSAGES.has(error.message.trim())
  ) {
    return translateMessage(error.message)
  }

  return fallback
}
