/*
|--------------------------------------------------------------------------
| Validator file
|--------------------------------------------------------------------------
|
| The validator file is used for configuring global transforms for VineJS.
| The transform below converts all VineJS date outputs from JavaScript
| Date objects to Luxon DateTime instances, so that validated dates are
| ready to use with Lucid models and other parts of the app that expect
| Luxon DateTime.
|
*/

import { DateTime } from 'luxon'
import vine, { SimpleMessagesProvider, VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

VineDate.transform((value) => DateTime.fromJSDate(value))

vine.messagesProvider = new SimpleMessagesProvider(
  {
    'required': 'El campo {{ field }} es obligatorio.',
    'string': 'El campo {{ field }} debe ser un texto válido.',
    'minLength': 'El campo {{ field }} debe tener al menos {{ min }} caracteres.',
    'maxLength': 'El campo {{ field }} no puede superar los {{ max }} caracteres.',
    'email': 'El campo {{ field }} debe ser un correo electrónico válido.',
    'uuid': 'El campo {{ field }} debe ser un identificador válido.',
    'enum': 'El valor seleccionado para {{ field }} no es válido.',
    'number': 'El campo {{ field }} debe ser un número válido.',
    'min': 'El campo {{ field }} debe ser mayor o igual a {{ min }}.',
    'max': 'El campo {{ field }} debe ser menor o igual a {{ max }}.',
    'positive': 'El campo {{ field }} debe ser un número positivo.',
    'boolean': 'El campo {{ field }} debe ser verdadero o falso.',
    'date': 'El campo {{ field }} debe ser una fecha válida.',
    'array': 'El campo {{ field }} debe ser una lista válida.',
    'array.minLength': 'El campo {{ field }} debe tener al menos {{ min }} elementos.',
    'array.maxLength': 'El campo {{ field }} no puede superar los {{ max }} elementos.',
    'regex': 'El formato del campo {{ field }} no es válido.',
    'file': 'Debes adjuntar un archivo válido.',
    'file.extname': 'Formato de archivo no permitido.',
    'file.size': 'El archivo supera el tamaño máximo permitido ({{ size }}).',
  },
  {
    name: 'nombre',
    email: 'correo',
    password: 'contraseña',
    roleId: 'rol',
    phone: 'teléfono',
    jobTitle: 'cargo',
    department: 'departamento',
    internalCode: 'código interno',
    assetTag: 'placa de inventario',
    serial: 'serial',
    type: 'tipo',
    brand: 'marca',
    model: 'modelo',
    macAddress: 'dirección MAC',
    processor: 'procesador',
    storageType: 'tipo de almacenamiento',
    storageCapacityGb: 'capacidad de almacenamiento (GB)',
    ownershipType: 'tipo de propiedad',
    status: 'estado',
    headquarterId: 'sede',
    locationId: 'ubicación',
    currentResponsibleId: 'responsable principal',
    secondaryResponsibleId: 'responsable secundario',
    purchaseDate: 'fecha de compra',
    warrantyUntil: 'garantía hasta',
    leaseProvider: 'proveedor de arriendo',
    leaseContractNumber: 'contrato de arriendo',
    leaseUntil: 'fin de arriendo',
    notes: 'observaciones',
    equipmentId: 'equipo',
    userId: 'usuario',
    borrowerName: 'nombre del solicitante',
    requestedItem: 'elemento solicitado',
    estimatedReturnAt: 'devolución estimada',
    loanedAt: 'fecha de préstamo',
    requestedAt: 'fecha de solicitud',
    returnedAt: 'fecha de devolución',
    requestMode: 'modo de solicitud',
    reason: 'motivo',
    signatureImage: 'firma de entrega',
    receivedSignatureImage: 'firma de recibido',
    maintenanceType: 'tipo de mantenimiento',
    priority: 'prioridad',
    scheduledFor: 'fecha programada',
    assignedTechnicianId: 'técnico asignado',
    frequencyMonths: 'frecuencia (meses)',
    performedAt: 'fecha realizada',
    closedAt: 'fecha de cierre',
    receivedAt: 'fecha de recepción',
    performedBy: 'técnico responsable',
    cost: 'costo de mano de obra',
    componentsCost: 'costo de repuestos',
    nextMaintenanceAt: 'próximo mantenimiento',
    stage: 'etapa',
    schedules: 'programaciones',
    title: 'título',
    description: 'descripción',
    note: 'nota',
    assignedTo: 'responsable asignado',
    city: 'ciudad',
    address: 'dirección',
    floor: 'piso',
    area: 'área',
    office: 'oficina',
    memberIds: 'participantes',
    body: 'mensaje',
    file: 'archivo',
  }
)
