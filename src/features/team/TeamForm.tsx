import { useState, type FormEvent } from 'react'
import type { TeamInput } from '../../data/teams'
import { LIMITS } from '../../domain/limits'
import { MODALITIES, MODALITY_ORDER } from '../../domain/modalities'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { TextField } from '../../ui/Field'

// Colores habituales de equipaciones
export const SHIRTS = ['#c8102e', '#7a1f3d', '#0b4ea2', '#6cabdd', '#13294b', '#00843d', '#f6c700', '#ff6b00', '#5b2a86', '#141414', '#f4f4f4', '#8a8d8f']
const NUMBERS = ['#ffffff', '#141414', '#f6c700', '#c8102e', '#13294b']
export const KEEPERS = ['#f2c200', '#39d353', '#ff6b00', '#ff4fa3', '#22b8cf', '#141414', '#8a8d8f']

export function Swatches({
  label,
  value,
  colors,
  onChange,
}: {
  label: string
  value: string
  colors: string[]
  onChange: (color: string) => void
}) {
  const custom = !colors.includes(value.toLowerCase())
  return (
    <fieldset className="swatches">
      <legend className="field__label">{label}</legend>
      <div className="swatches__row">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            className="swatch"
            style={{ background: color }}
            aria-label={`Color ${color}`}
            aria-pressed={value.toLowerCase() === color}
            onClick={() => onChange(color)}
          />
        ))}
        <label className={`swatch swatch--custom${custom ? ' is-on' : ''}`} style={custom ? { background: value } : undefined}>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label}: otro color`} />
          <span aria-hidden="true">+</span>
        </label>
      </div>
    </fieldset>
  )
}

export const DEFAULT_TEAM: TeamInput = {
  name: '',
  modality: 'f11',
  shirtColor: '#c8102e',
  numberColor: '#ffffff',
  gkColor: '#f2c200',
}

/** Formulario de equipo (crear y editar) */
export function TeamForm({
  initial,
  submitLabel,
  onSubmit,
  modalityHint,
}: {
  initial: TeamInput
  submitLabel: string
  onSubmit: (value: TeamInput) => void
  modalityHint?: string
}) {
  const [value, setValue] = useState(initial)
  const set = (patch: Partial<TeamInput>) => setValue((v) => ({ ...v, ...patch }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!value.name.trim()) return
    onSubmit(value)
  }

  return (
    <form className="form" onSubmit={submit}>
      <TextField
        label="Nombre del equipo"
        value={value.name}
        maxLength={LIMITS.teamName}
        placeholder="Ej.: Alevín A, CD Barrio Juvenil…"
        onChange={(e) => set({ name: e.target.value })}
        autoComplete="off"
        required
      />
      <div className="field">
        <span className="field__label">Modalidad</span>
        <Segmented
          label="Modalidad"
          value={value.modality}
          onChange={(modality) => set({ modality })}
          options={MODALITY_ORDER.map((m) => ({ value: m, label: MODALITIES[m].short, ariaLabel: MODALITIES[m].label }))}
        />
        <p className="field__hint">{modalityHint ?? `${MODALITIES[value.modality].label}: ${MODALITIES[value.modality].players} jugadores en el campo.`}</p>
      </div>

      <div className="kit">
        <div className="kit__preview" aria-hidden="true">
          <span className="kit__disc" style={{ background: value.shirtColor, color: value.numberColor }}>
            10
          </span>
          <span className="kit__disc" style={{ background: value.gkColor, color: '#111' }}>
            1
          </span>
        </div>
        <div className="kit__fields">
          <Swatches label="Camiseta" value={value.shirtColor} colors={SHIRTS} onChange={(c) => set({ shirtColor: c })} />
          <Swatches label="Dorsal" value={value.numberColor} colors={NUMBERS} onChange={(c) => set({ numberColor: c })} />
          <Swatches label="Portero" value={value.gkColor} colors={KEEPERS} onChange={(c) => set({ gkColor: c })} />
        </div>
      </div>

      <Button type="submit" variant="primary" size="lg" block disabled={!value.name.trim()}>
        {submitLabel}
      </Button>
    </form>
  )
}
