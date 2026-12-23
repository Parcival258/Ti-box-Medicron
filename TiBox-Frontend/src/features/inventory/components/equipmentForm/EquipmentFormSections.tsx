import type { EquipmentCatalogs } from '../../types/equipmentCatalogs'
import type { LocationSelectorOptions, LocationSelectorState } from '../EquipmentFormModal'
import { FieldGroup, Input, Select, Textarea } from './EquipmentFormFields'
import type { EquipmentFormState } from './equipmentFormState'
import { statusOptions } from './equipmentFormState'

type EquipmentFormSectionsProps = {
  catalogs: EquipmentCatalogs | null
  codePreview: string
  form: EquipmentFormState
  isLoadingCodePreview: boolean
  locationOptions: LocationSelectorOptions
  locationSelector: LocationSelectorState
  mode: 'create' | 'edit'
  showHardwareFields: boolean
  showNetworkFields: boolean
  onChangeField: <Key extends keyof EquipmentFormState>(
    key: Key,
    value: EquipmentFormState[Key]
  ) => void
  onChangeLocationArea: (value: string) => void
  onChangeLocationFloor: (value: string) => void
}

export function EquipmentFormSections({
  catalogs,
  codePreview,
  form,
  isLoadingCodePreview,
  locationOptions,
  locationSelector,
  mode,
  showHardwareFields,
  showNetworkFields,
  onChangeField,
  onChangeLocationArea,
  onChangeLocationFloor,
}: EquipmentFormSectionsProps) {
  const isLeased = form.ownershipType === 'leased'
  const showTechnicalSection = showNetworkFields || showHardwareFields
  const technicalSectionTitle =
    showNetworkFields && showHardwareFields
      ? 'Red y hardware'
      : showNetworkFields
        ? 'Red'
        : 'Hardware'

  return (
    <div className="grid gap-5 p-5 lg:grid-cols-3">
      <FieldGroup title="Identificacion">
        <Select
          label="Tipo"
          required
          value={form.type}
          onChange={(value) => onChangeField('type', value)}
          options={Array.from(new Set([...(catalogs?.types ?? []), form.type].filter(Boolean))).map((type) => ({
            label: type,
            value: type,
          }))}
        />
        <Input
          hint={
            mode === 'create'
              ? 'Código estandarizado (3 letras del tipo + consecutivo de 4 dígitos, ej. TOR-0001).'
              : 'El código existente se conserva y no se reemplaza al editar.'
          }
          label="Código"
          placeholder={mode === 'create' ? 'Se genera automáticamente al elegir el tipo' : undefined}
          readOnly
          value={
            mode === 'create'
              ? isLoadingCodePreview
                ? 'Calculando...'
                : codePreview
              : form.internalCode
          }
          onChange={() => {}}
        />
        <Input
          label="Serial"
          maxLength={150}
          minLength={2}
          required
          value={form.serial}
          onChange={(value) => onChangeField('serial', value)}
        />
        <Input
          label="Placa de inventario"
          maxLength={100}
          value={form.assetTag}
          onChange={(value) => onChangeField('assetTag', value)}
        />
        <Input label="Marca" maxLength={120} value={form.brand} onChange={(value) => onChangeField('brand', value)} />
        <Input label="Modelo" maxLength={120} value={form.model} onChange={(value) => onChangeField('model', value)} />
      </FieldGroup>

      {showTechnicalSection && (
        <FieldGroup title={technicalSectionTitle}>
          {showNetworkFields && (
            <>
              <Input label="IP(s)" value={form.ipAddresses} onChange={(value) => onChangeField('ipAddresses', value)} />
              <Input label="MAC" maxLength={80} value={form.macAddress} onChange={(value) => onChangeField('macAddress', value)} />
            </>
          )}
          {showHardwareFields && (
            <>
              <Input label="Procesador" maxLength={150} value={form.processor} onChange={(value) => onChangeField('processor', value)} />
              <Input
                label="Tipo almacenamiento"
                maxLength={80}
                value={form.storageType}
                onChange={(value) => onChangeField('storageType', value)}
              />
              <Input
                label="Capacidad GB"
                min={0}
                type="number"
                value={form.storageCapacityGb}
                onChange={(value) => onChangeField('storageCapacityGb', value)}
              />
            </>
          )}
        </FieldGroup>
      )}

      <FieldGroup title="Estado y ubicacion">
        <Select
          label="Estado"
          value={form.status}
          onChange={(value) => onChangeField('status', value)}
          options={statusOptions}
        />
        <Select
          label="Propiedad"
          value={form.ownershipType}
          onChange={(value) => onChangeField('ownershipType', value as 'owned' | 'leased')}
          options={[
            { label: 'Propio', value: 'owned' },
            { label: 'Arrendado', value: 'leased' },
          ]}
        />
        <Select
          label="Sede"
          value={form.headquarterId}
          onChange={(value) => onChangeField('headquarterId', value)}
          options={(catalogs?.headquarters ?? []).map((headquarter) => ({
            label: headquarter.name,
            value: headquarter.id,
          }))}
        />
        <Select
          disabled={!form.headquarterId}
          label="Piso"
          value={locationSelector.floor}
          onChange={onChangeLocationFloor}
          options={locationOptions.floors}
        />
        <Select
          disabled={!locationSelector.floor}
          label="Area"
          value={locationSelector.area}
          onChange={onChangeLocationArea}
          options={locationOptions.areas}
        />
        <Select
          disabled={!locationSelector.floor || !locationSelector.area}
          label="Oficina"
          value={form.locationId}
          onChange={(value) => onChangeField('locationId', value)}
          options={locationOptions.offices}
        />
        <Select
          label="Responsable"
          value={form.currentResponsibleId}
          onChange={(value) => onChangeField('currentResponsibleId', value)}
          options={(catalogs?.responsibles ?? []).map((responsible) => ({
            label: responsible.name,
            value: responsible.id,
          }))}
        />
        <Select
          label="Responsable 2"
          value={form.secondaryResponsibleId}
          onChange={(value) => onChangeField('secondaryResponsibleId', value)}
          options={(catalogs?.responsibles ?? []).map((responsible) => ({
            label: responsible.name,
            value: responsible.id,
          }))}
        />
      </FieldGroup>

      <FieldGroup title="Garantia y arriendo">
        <Input
          label="Fecha compra"
          type="date"
          value={form.purchaseDate}
          onChange={(value) => onChangeField('purchaseDate', value)}
        />
        <Input
          label="Garantia hasta"
          type="date"
          value={form.warrantyUntil}
          onChange={(value) => onChangeField('warrantyUntil', value)}
        />
        <Input
          hint={isLeased ? 'Obligatorio para equipos arrendados.' : undefined}
          label={isLeased ? 'Proveedor leasing *' : 'Proveedor leasing'}
          maxLength={150}
          required={isLeased}
          value={form.leaseProvider}
          onChange={(value) => onChangeField('leaseProvider', value)}
        />
        <Input
          hint={isLeased ? 'Obligatorio para equipos arrendados.' : undefined}
          label={isLeased ? 'Contrato leasing *' : 'Contrato leasing'}
          maxLength={150}
          required={isLeased}
          value={form.leaseContractNumber}
          onChange={(value) => onChangeField('leaseContractNumber', value)}
        />
        <Input
          label={isLeased ? 'Fin arriendo *' : 'Fin arriendo'}
          required={isLeased}
          type="date"
          value={form.leaseUntil}
          onChange={(value) => onChangeField('leaseUntil', value)}
        />
      </FieldGroup>

      <div className={showTechnicalSection ? 'lg:col-span-2' : 'lg:col-span-3'}>
        <FieldGroup title="Notas">
          <Textarea label="Notas" value={form.notes} onChange={(value) => onChangeField('notes', value)} />
        </FieldGroup>
      </div>
    </div>
  )
}
