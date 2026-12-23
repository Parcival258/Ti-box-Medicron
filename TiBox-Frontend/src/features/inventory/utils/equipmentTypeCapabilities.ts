import type { EquipmentTypeConfig } from '../types/equipmentCatalogs'

export type EquipmentTypeCapabilities = {
  hasHardwareFields: boolean
  hasNetworkFields: boolean
}

const EXCLUDED_NETWORK_PATTERN = /\b(?:webcam|camara web|web cam)\b/

const COMPUTE_PATTERNS: RegExp[] = [
  /\bportatil(?:es)?\b/,
  /\blaptop(?:s)?\b/,
  /\bnotebook(?:s)?\b/,
  /\bultrabook(?:s)?\b/,
  /\bchromebook(?:s)?\b/,
  /\bdesktop(?:s)?\b/,
  /\btorre(?:s)?\b/,
  /\bcomputador(?:a|es|as)?\b/,
  /\bordenador(?:es)?\b/,
  /\bequipo(?:s)? de computo\b/,
  /\bmini pc\b/,
  /\bpc\b/,
  /\bcpu\b/,
  /\ball in one\b/,
  /\btodo en uno\b/,
  /\baio\b/,
  /\bworkstation(?:s)?\b/,
  /\bestacion(?:es)? de trabajo\b/,
  /\bthin client(?:s)?\b/,
  /\bcliente(?:s)? ligero(?:s)?\b/,
  /\bservidor(?:es)?\b/,
  /\bserver(?:s)?\b/,
  /\bimac\b/,
  /\bmacbook\b/,
  /\bmac mini\b/,
  /\bmac studio\b/,
  /\bmac\b/,
  /\btablet(?:s|a|as)?\b/,
  /\bipad(?:s)?\b/,
  /\bcelular(?:es)?\b/,
  /\bsmartphone(?:s)?\b/,
  /\bmovil(?:es)?\b/,
]

const NETWORK_ONLY_PATTERNS: RegExp[] = [
  /\bimpresora(?:s)?\b/,
  /\bmultifuncional(?:es)?\b/,
  /\bplotter(?:s)?\b/,
  /\brouter(?:s)?\b/,
  /\benrutador(?:es)?\b/,
  /\bswitch(?:es)?\b/,
  /\bconmutador(?:es)?\b/,
  /\baccess point(?:s)?\b/,
  /\bpunto(?:s)? de acceso\b/,
  /\bfirewall(?:s)?\b/,
  /\bmodem(?:s)?\b/,
  /\brepetidor(?:es)?\b/,
  /\bantena(?:s)?\b/,
  /\bnas\b/,
  /\bsan\b/,
  /\btelefono(?:s)?\b/,
  /\bvoip\b/,
  /\bcitofono(?:s)?\b/,
  /\bcamara(?:s)? ip\b/,
  /\bcamara(?:s)? de seguridad\b/,
  /\bcctv\b/,
  /\bnvr\b/,
  /\bdvr\b/,
  /\bbiometrico(?:s)?\b/,
  /\bcontrol de acceso\b/,
]

function normalizeTypeName(typeName: string): string {
  return typeName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function inferEquipmentTypeCapabilities(typeName: string): EquipmentTypeCapabilities {
  const normalized = normalizeTypeName(typeName)

  if (!normalized || EXCLUDED_NETWORK_PATTERN.test(normalized)) {
    return { hasNetworkFields: false, hasHardwareFields: false }
  }

  if (COMPUTE_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { hasNetworkFields: true, hasHardwareFields: true }
  }

  if (NETWORK_ONLY_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { hasNetworkFields: true, hasHardwareFields: false }
  }

  return { hasNetworkFields: false, hasHardwareFields: false }
}

export function resolveEquipmentTypeCapabilities(
  typeName: string,
  typeConfigs?: EquipmentTypeConfig[]
): EquipmentTypeCapabilities {
  const normalized = normalizeTypeName(typeName)

  if (!normalized) {
    return { hasNetworkFields: false, hasHardwareFields: false }
  }

  const matched = typeConfigs?.find((config) => normalizeTypeName(config.name) === normalized)

  if (matched) {
    return {
      hasNetworkFields: Boolean(matched.hasNetworkFields),
      hasHardwareFields: Boolean(matched.hasHardwareFields),
    }
  }

  return inferEquipmentTypeCapabilities(typeName)
}
