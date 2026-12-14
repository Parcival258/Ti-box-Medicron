import vine, { SimpleMessagesProvider } from '@vinejs/vine'

/**
 * Shared rules for email and password.
 */
const email = () => vine.string().trim().email().maxLength(254)
const password = () =>
  vine
    .string()
    .minLength(8)
    .maxLength(128)
    .regex(/^(?=.*\p{L})(?=.*\d).+$/u)

const userMessagesProvider = new SimpleMessagesProvider({
  'name.required': 'El nombre es obligatorio.',
  'name.minLength': 'El nombre debe tener al menos 2 caracteres.',
  'name.maxLength': 'El nombre no puede superar los 150 caracteres.',
  'email.required': 'El correo es obligatorio.',
  'email.email': 'Ingresa un correo electrónico válido.',
  'email.maxLength': 'El correo no puede superar los 254 caracteres.',
  'password.required': 'La contraseña es obligatoria.',
  'password.minLength': 'La contraseña debe tener al menos 8 caracteres.',
  'password.maxLength': 'La contraseña no puede superar los 128 caracteres.',
  'password.regex': 'La contraseña debe incluir al menos una letra y un número.',
  'roleId.uuid': 'El rol seleccionado no es válido.',
  'phone.maxLength': 'El teléfono no puede superar los 50 caracteres.',
  'jobTitle.maxLength': 'El cargo no puede superar los 120 caracteres.',
  'department.maxLength': 'El departamento no puede superar los 120 caracteres.',
})

/**
 * Validator to use when performing self-signup
 */
export const signupValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(150),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

/**
 * Validator to use before validating user credentials
 * during login
 */
export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})

export const userCreateValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(150),
  email: email(),
  password: password(),
  roleId: vine.string().uuid().optional(),
  phone: vine.string().trim().maxLength(50).optional(),
  jobTitle: vine.string().trim().maxLength(120).optional(),
  department: vine.string().trim().maxLength(120).optional(),
  isActive: vine.boolean().optional(),
})
userCreateValidator.messagesProvider = userMessagesProvider

export const userUpdateValidator = vine.create({
  name: vine.string().trim().minLength(2).maxLength(150),
  email: email(),
  password: password().optional(),
  roleId: vine.string().uuid().optional(),
  phone: vine.string().trim().maxLength(50).optional(),
  jobTitle: vine.string().trim().maxLength(120).optional(),
  department: vine.string().trim().maxLength(120).optional(),
  isActive: vine.boolean().optional(),
})
userUpdateValidator.messagesProvider = userMessagesProvider
