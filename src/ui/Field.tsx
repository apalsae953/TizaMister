import { useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string
  children: (id: string) => ReactNode
}

/** Etiqueta + control + ayuda/error, con los ids enlazados para accesibilidad */
export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId()
  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      {children(id)}
      {error ? (
        <p className="field__error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  hint?: ReactNode
  error?: string
}

export function TextField({ label, hint, error, className = '', ...rest }: TextFieldProps) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(id) => <input id={id} className={`input ${className}`} aria-invalid={!!error} {...rest} />}
    </Field>
  )
}

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  hint?: ReactNode
}

export function TextArea({ label, hint, className = '', ...rest }: TextAreaProps) {
  return (
    <Field label={label} hint={hint}>
      {(id) => <textarea id={id} className={`input input--area ${className}`} {...rest} />}
    </Field>
  )
}
