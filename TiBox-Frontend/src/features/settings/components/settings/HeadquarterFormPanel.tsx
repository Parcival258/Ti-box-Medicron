import type { FormEvent } from 'react'
import { FloatingFormPanel } from './FloatingFormPanel'
import {
  Checkbox,
  FormActions,
  Input,
  Textarea,
} from '../../pages/SettingsFormFields'
import type { HeadquarterForm } from '../../pages/settingsForms'

type HeadquarterFormPanelProps = {
  errorMessage?: string | null
  form: HeadquarterForm
  isEditing: boolean
  isSubmitting: boolean
  onCancel: () => void
  onFieldChange: <Key extends keyof HeadquarterForm>(key: Key, value: HeadquarterForm[Key]) => void
  onSubmit: (event: FormEvent) => void
}

export function HeadquarterFormPanel({
  errorMessage,
  form,
  isEditing,
  isSubmitting,
  onCancel,
  onFieldChange,
  onSubmit,
}: HeadquarterFormPanelProps) {
  return (
    <FloatingFormPanel title={isEditing ? 'Editar sede' : 'Nueva sede'} onClose={onCancel}>
      <form className="space-y-3" onSubmit={onSubmit}>
        <Input
          label="Nombre"
          maxLength={150}
          minLength={2}
          required
          value={form.name}
          onChange={(value) => onFieldChange('name', value)}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Ciudad"
            maxLength={120}
            value={form.city}
            onChange={(value) => onFieldChange('city', value)}
          />
          <Input
            label="Direccion"
            value={form.address}
            onChange={(value) => onFieldChange('address', value)}
          />
        </div>
        <Textarea
          label="Descripcion"
          value={form.description}
          onChange={(value) => onFieldChange('description', value)}
        />
        <Checkbox
          checked={form.isActive}
          label="Sede activa"
          onChange={(value) => onFieldChange('isActive', value)}
        />
        {errorMessage && (
          <p className="rounded-md border border-red-900 bg-red-950/30 px-3 py-2 text-sm text-red-200">
            {errorMessage}
          </p>
        )}
        <FormActions canCancel isSubmitting={isSubmitting} onCancel={onCancel} />
      </form>
    </FloatingFormPanel>
  )
}
