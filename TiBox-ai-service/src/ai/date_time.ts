export function getAppTimeZone(): string {
  return process.env.APP_TIMEZONE?.trim() || 'America/Bogota'
}

function parseValidDate(value?: string | Date | null): Date {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? new Date() : value
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = new Date(value.trim())
    if (!Number.isNaN(parsed.getTime())) {
      return parsed
    }
  }
  return new Date()
}

export function formatReferenceDateTime(
  referenceTime?: string | Date | null,
  timeZone = getAppTimeZone()
): { humanReadable: string; isoWithOffset: string; timeZone: string } {
  const date = parseValidDate(referenceTime)

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZoneName: 'longOffset',
  }).formatToParts(date)

  const partMap = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  const year = partMap.year ?? '1970'
  const month = partMap.month ?? '01'
  const day = partMap.day ?? '01'
  const hour = partMap.hour === '24' ? '00' : (partMap.hour ?? '00')
  const minute = partMap.minute ?? '00'
  const second = partMap.second ?? '00'

  const rawOffset = partMap.timeZoneName ?? ''
  let offset = '-05:00'
  if (rawOffset === 'GMT' || rawOffset === 'UTC') {
    offset = '+00:00'
  } else {
    const match = rawOffset.match(/(?:GMT|UTC)([+-]\d{2}:\d{2})/)
    if (match) {
      offset = match[1]
    }
  }

  const humanReadable = new Intl.DateTimeFormat('es-CO', {
    timeZone,
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)

  return {
    isoWithOffset: `${year}-${month}-${day}T${hour}:${minute}:${second}${offset}`,
    humanReadable,
    timeZone,
  }
}

export function formatDateTimeForTelegram(
  iso: string | null | undefined,
  timeZone = getAppTimeZone()
): string | null {
  if (!iso || !iso.trim()) {
    return null
  }

  const date = new Date(iso.trim())
  if (Number.isNaN(date.getTime())) {
    return null
  }

  return new Intl.DateTimeFormat('es-CO', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}
