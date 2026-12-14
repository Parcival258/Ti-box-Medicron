import type { FormEvent } from 'react'
import { FloatingFormPanel } from './FloatingFormPanel'
import {
  Checkbox,
  FormActions,
  Input,
  Select,
  Textarea,
} from '../../pages/SettingsFormFields'
import type { Headquarter } from '../../types'
import type { LocationForm } from '../../pages/settingsForms'

type LocationFormPanelProps = {
  activeHeadquarterId: string
  errorMessage?: string | null
  form: LocationForm
  headquarters: Headquarter[]
  isEditing: boolean
  isSubmitting: boolean
  onCancel: () => void
  onFieldChange: <Key extends keyof LocationForm>(key: Key, value: LocationForm[Key]) => void
  onSubmit: (event: FormEvent) => void
}

export function LocationFormPanel({
  activeHeadquarterId,
  errorMessage,
  form,
  headquarters,
  isEditing,
  isSubmitting,
  onCancel,
  onFieldChange,
  onSubmit,
}: LocationFormPanelProps) {
  return (
    <FloatingFormPanel title={isEditing ? 'Editar ubicacion' : 'Nueva ubicacion'} onClose={onCancel}>
      <form className="grid gap-3 lg:grid-cols-2" onSubmit={onSubmit}>
        <Select
          label="Sede"
          value={form.headquarterId || activeHeadquarterId}
          onChange={(value) => onFieldChange('headquarterId', value)}
          options={headquarters.map((headquarter) => ({
            label: headquarter.name,
            value: headquarter.id,
          }))}
        />
        <Input label="Piso" maxLength={50} value={form.floor} onChange={(value) => onFieldChange('floor', value)} />
        <Input label="Area" maxLength={120} value={form.area} onChange={(value) => onFieldChange('area', value)} />
        <Input label="Oficina" maxLength={120} value={form.office} onChange={(value) => onFieldChange('office', value)} />
        <div className="lg:col-span-2">
          <Textarea
            label="Descripcion"
            value={form.description}
            onChange={(value) => onFieldChange('description', value)}
          />
        </div>
        {errorMessage && (
          <p className="rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200 lg:col-span-2">
            {errorMessage}
          </p>
        )}
        <Checkbox
          checked={form.isActive}
          label="Ubicacion activa"
          onChange={(value) => onFieldChange('isActive', value)}
        />
        <div className="flex items-end justify-end">
          <FormActions canCancel isSubmitting={isSubmitting} onCancel={onCancel} />
        </div>
      </form>
    </FloatingFormPanel>
  )
}
