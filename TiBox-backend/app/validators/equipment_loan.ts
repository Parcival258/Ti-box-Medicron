import vine from '@vinejs/vine'

const signatureImageRule = () =>
  vine
    .string()
    .trim()
    .maxLength(500_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/)
    .optional()

export const listEquipmentLoansValidator = vine.create({
  equipmentId: vine.string().uuid().optional(),
  page: vine.number().positive().optional(),
  perPage: vine.number().positive().max(100).optional(),
  status: vine
    .enum(['requested', 'active', 'returned', 'overdue', 'cancelled', 'rejected'])
    .optional(),
})

export const requestEquipmentLoanValidator = vine.create({
  estimatedReturnAt: vine.date(),
  notes: vine.string().trim().optional(),
  requestedItem: vine.string().trim().minLength(2),
})

export const approveEquipmentLoanValidator = vine.create({
  equipmentId: vine.string().uuid(),
})

export const rejectEquipmentLoanValidator = vine.create({
  reason: vine.string().trim().minLength(2),
})

export const createEquipmentLoanValidator = vine.create({
  borrowerName: vine.string().trim().minLength(2).maxLength(150).optional(),
  equipmentId: vine.string().uuid(),
  estimatedReturnAt: vine.date(),
  loanedAt: vine.date().optional(),
  notes: vine.string().trim().optional(),
  receivedSignatureImage: signatureImageRule(),
  requestedAt: vine.date().optional(),
  requestedItem: vine.string().trim().minLength(2),
  requestMode: vine.string().trim().maxLength(80).optional(),
  signatureImage: signatureImageRule(),
  userId: vine.string().uuid().optional(),
})

export const returnEquipmentLoanValidator = vine.create({
  notes: vine.string().trim().optional(),
  receivedSignatureImage: signatureImageRule(),
  returnedAt: vine.date().optional(),
})
