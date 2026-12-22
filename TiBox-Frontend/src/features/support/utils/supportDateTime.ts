export function isoToDateTimeLocalInput(iso: string | null | undefined): string {
  if (!iso || !iso.trim()) return ''
  const date = new Date(iso.trim())
  if (Number.isNaN(date.getTime())) return ''

  const pad = (value: number) => String(value).padStart(2, '0')
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

export function dateTimeLocalInputToIso(localValue: string): string | null {
  const trimmed = localValue.trim()
  if (!trimmed) return null
  const date = new Date(trimmed)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString()
}

export function hasDistinctSupportTimestamp(
  occurredAt: string | null | undefined,
  createdAt: string | null | undefined
): boolean {
  if (!occurredAt || !createdAt) return false
  const occurredMs = new Date(occurredAt).getTime()
  const createdMs = new Date(createdAt).getTime()
  if (Number.isNaN(occurredMs) || Number.isNaN(createdMs)) return false
  return Math.abs(occurredMs - createdMs) >= 60_000
}
