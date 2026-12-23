import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'

export type GeneratedEquipmentCode = {
  code: string
  nextNumber: number
  prefix: string
}

const MAX_SEQUENCE_DIGITS = 7
const MIN_SEQUENCE_DIGITS = 4

export function tryExtractEquipmentCodePrefix(type: string): string | null {
  const normalized = type
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)

  return normalized.length > 0 ? normalized : null
}

export function extractEquipmentCodePrefix(type: string): string {
  const prefix = tryExtractEquipmentCodePrefix(type)

  if (!prefix) {
    throw new Error('Equipment type must contain at least one alphanumeric character')
  }

  return prefix
}

export function formatEquipmentCode(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(MIN_SEQUENCE_DIGITS, '0')}`
}

export function computeNextSequenceFromCodes(prefix: string, existingCodes: string[]): number {
  const normalizedPrefix = prefix.toUpperCase()
  const pattern = new RegExp(`^${normalizedPrefix}-(\\d+)$`, 'i')
  const occupied = new Set<string>()
  let maxSequence = 0

  for (const rawCode of existingCodes) {
    const trimmed = rawCode.trim().toUpperCase()
    if (!trimmed) {
      continue
    }

    occupied.add(trimmed)

    const match = pattern.exec(trimmed)
    if (!match || match[1].length > MAX_SEQUENCE_DIGITS) {
      continue
    }

    const parsed = Number.parseInt(match[1], 10)
    if (Number.isSafeInteger(parsed) && parsed > maxSequence) {
      maxSequence = parsed
    }
  }

  let next = maxSequence + 1
  while (occupied.has(formatEquipmentCode(normalizedPrefix, next))) {
    next += 1
  }

  return next
}

export default class EquipmentCodeService {
  canBuildPrefix(type: string): boolean {
    return tryExtractEquipmentCodePrefix(type) !== null
  }

  async previewNextCode(type: string): Promise<GeneratedEquipmentCode> {
    const prefix = extractEquipmentCodePrefix(type)
    const rows = await db
      .from('equipment')
      .select('internal_code')
      .whereRaw('UPPER(internal_code) LIKE ?', [`${prefix}-%`])

    const existingCodes = rows
      .map((row: { internal_code?: string | null }) => row.internal_code)
      .filter((code): code is string => typeof code === 'string')

    const nextNumber = computeNextSequenceFromCodes(prefix, existingCodes)

    return {
      prefix,
      nextNumber,
      code: formatEquipmentCode(prefix, nextNumber),
    }
  }

  async generateNextCode(
    type: string,
    trx: TransactionClientContract
  ): Promise<GeneratedEquipmentCode> {
    const prefix = extractEquipmentCodePrefix(type)

    if (trx.dialect.name === 'postgres') {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(hashtext(?))', [
        `equipment_internal_code:${prefix}`,
      ])
    }

    const rows = await trx
      .from('equipment')
      .select('internal_code')
      .whereRaw('UPPER(internal_code) LIKE ?', [`${prefix}-%`])

    const existingCodes = rows
      .map((row: { internal_code?: string | null }) => row.internal_code)
      .filter((code): code is string => typeof code === 'string')

    const nextNumber = computeNextSequenceFromCodes(prefix, existingCodes)

    return {
      prefix,
      nextNumber,
      code: formatEquipmentCode(prefix, nextNumber),
    }
  }
}
