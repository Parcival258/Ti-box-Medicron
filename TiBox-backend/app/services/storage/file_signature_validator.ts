import type { MultipartFile } from '@adonisjs/bodyparser'
import { open } from 'node:fs/promises'
import { basename } from 'node:path'

const SIGNATURE_BYTES_READ = 8

const MAGIC_PREFIXES: Record<string, number[][]> = {
  jpg: [[0xff, 0xd8, 0xff]],
  jpeg: [[0xff, 0xd8, 0xff]],
  png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  pdf: [[0x25, 0x50, 0x44, 0x46, 0x2d]],
  docx: [
    [0x50, 0x4b, 0x03, 0x04],
    [0x50, 0x4b, 0x05, 0x06],
    [0x50, 0x4b, 0x07, 0x08],
  ],
  xlsx: [
    [0x50, 0x4b, 0x03, 0x04],
    [0x50, 0x4b, 0x05, 0x06],
    [0x50, 0x4b, 0x07, 0x08],
  ],
  doc: [[0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]],
  xls: [[0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]],
}

export function sanitizeAttachmentFileName(clientName: string) {
  const withoutControls = Array.from(basename(clientName))
    .map((char) => {
      const code = char.charCodeAt(0)
      return code < 32 || code === 127 ? '_' : char
    })
    .join('')
  const sanitized = withoutControls
    .replace(/["\\/:*?<>|]/g, '_')
    .trim()
    .slice(0, 180)
  return sanitized || 'attachment'
}

export async function hasValidAttachmentSignature(file: MultipartFile) {
  const extension = file.extname?.replace(/[^a-z0-9]/gi, '').toLowerCase()
  const expectedSignatures = extension ? MAGIC_PREFIXES[extension] : undefined

  if (!expectedSignatures || !file.tmpPath) {
    return false
  }

  const handle = await open(file.tmpPath, 'r')
  try {
    const buffer = Buffer.alloc(SIGNATURE_BYTES_READ)
    const { bytesRead } = await handle.read(buffer, 0, SIGNATURE_BYTES_READ, 0)

    return expectedSignatures.some(
      (signature) =>
        bytesRead >= signature.length && signature.every((byte, index) => buffer[index] === byte)
    )
  } finally {
    await handle.close()
  }
}
