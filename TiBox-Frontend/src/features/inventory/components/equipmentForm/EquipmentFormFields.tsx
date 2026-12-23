import type { ReactNode } from 'react'
import { DateInput } from '@/shared/ui/DateInput'

export function FieldGroup({ children, title }: { children: ReactNode; title: string }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {children}
    </section>
  )
}

export function Input({
  disabled,
  hint,
  label,
  maxLength,
  min,
  minLength,
  onChange,
  placeholder,
  readOnly,
  required,
  type = 'text',
  value,
}: {
  disabled?: boolean
  hint?: string
  label: string
  maxLength?: number
  min?: number
  minLength?: number
  onChange: (value: string) => void
  placeholder?: string
  readOnly?: boolean
  required?: boolean
  type?: string
  value: string
}) {
  if (type === 'date') {
    return <DateInput label={label} required={required} value={value} onChange={onChange} />
  }

  return (
    <label className="block text-sm">
      <span className="text-slate-500">{label}</span>
      <input
        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition focus:border-cyan-500 read-only:cursor-not-allowed read-only:bg-slate-900 read-only:text-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={disabled}
        maxLength={maxLength}
        min={min}
        minLength={minLength}
        placeholder={placeholder}
        readOnly={readOnly}
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  )
}

export function Select({
  disabled,
  label,
  onChange,
  options,
  required,
  value,
}: {
  disabled?: boolean
  label: string
  onChange: (value: string) => void
  options: Array<{ label: string; value: string }>
  required?: boolean
  value: string
}) {
  return (
    <label className="block text-sm">
      <span className="text-slate-500">{label}</span>
      <select
        className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Sin seleccionar</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Textarea({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  return (
    <label className="block text-sm">
      <span className="text-slate-500">{label}</span>
      <textarea
        className="mt-1 min-h-32 w-full resize-y rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-200 outline-none transition focus:border-cyan-500"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
