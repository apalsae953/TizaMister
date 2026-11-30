import type { ReactNode } from 'react'

export interface ChoiceOption<T extends string> {
  value: T
  label: ReactNode
  /** Texto accesible si la etiqueta es un icono */
  ariaLabel?: string
}

interface SegmentedProps<T extends string> {
  value: T
  options: ChoiceOption<T>[]
  onChange: (value: T) => void
  label: string
  size?: 'sm' | 'md'
}

/** Control segmentado (como los de iOS) para elegir una opción entre pocas */
export function Segmented<T extends string>({ value, options, onChange, label, size = 'md' }: SegmentedProps<T>) {
  return (
    <div className={`segmented segmented--${size}`} role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          aria-label={option.ariaLabel}
          className="segmented__item"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

interface ChipsProps<T extends string> {
  value: T | null
  options: ChoiceOption<T>[]
  onChange: (value: T) => void
  label: string
  /** Permite desmarcar tocando otra vez */
  allowEmpty?: boolean
  onClear?: () => void
}

/** Grupo de chips de selección única (envuelve en varias líneas) */
export function Chips<T extends string>({ value, options, onChange, label, allowEmpty, onClear }: ChipsProps<T>) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            className="chip"
            onClick={() => (selected && allowEmpty ? onClear?.() : onChange(option.value))}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
