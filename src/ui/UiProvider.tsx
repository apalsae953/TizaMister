import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { onAppError } from '../lib/errors'
import { Button } from './Button'
import { TextField } from './Field'
import { Sheet } from './Sheet'

// Avisos (toasts), confirmaciones y preguntas de texto, accesibles desde
// cualquier pantalla con useUi().

interface ToastOptions {
  tone?: 'default' | 'error' | 'success'
  action?: { label: string; onClick: () => void }
  duration?: number
}

interface ConfirmOptions {
  title: string
  message?: ReactNode
  confirmLabel?: string
  danger?: boolean
}

interface PromptOptions {
  title: string
  label: string
  initial?: string
  placeholder?: string
  confirmLabel?: string
  maxLength?: number
  /** "password" para pedir la contraseña */
  inputType?: 'text' | 'password'
  message?: ReactNode
}

interface UiApi {
  toast: (message: string, options?: ToastOptions) => void
  confirm: (options: ConfirmOptions) => Promise<boolean>
  prompt: (options: PromptOptions) => Promise<string | null>
}

const UiContext = createContext<UiApi | null>(null)

interface ToastItem extends ToastOptions {
  id: number
  message: string
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)
  const [promptState, setPromptState] = useState<(PromptOptions & { resolve: (v: string | null) => void }) | null>(
    null,
  )
  const [promptValue, setPromptValue] = useState('')
  const seq = useRef(0)

  const toast = useCallback((message: string, options: ToastOptions = {}) => {
    const id = ++seq.current
    setToasts((list) => [...list.slice(-2), { id, message, ...options }])
    const duration = options.duration ?? (options.action ? 5000 : 3200)
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), duration)
  }, [])

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setConfirmState({ ...options, resolve })),
    [],
  )

  const prompt = useCallback((options: PromptOptions) => {
    setPromptValue(options.initial ?? '')
    return new Promise<string | null>((resolve) => setPromptState({ ...options, resolve }))
  }, [])

  // Los errores de guardado en segundo plano se muestran como aviso
  useEffect(() => onAppError((message) => toast(message, { tone: 'error', duration: 5000 })), [toast])

  const closeConfirm = (ok: boolean) => {
    confirmState?.resolve(ok)
    setConfirmState(null)
  }
  const closePrompt = (value: string | null) => {
    promptState?.resolve(value)
    setPromptState(null)
  }

  return (
    <UiContext.Provider value={{ toast, confirm, prompt }}>
      {children}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone ?? 'default'}`} role={t.tone === 'error' ? 'alert' : 'status'}>
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast__action"
                onClick={() => {
                  t.action!.onClick()
                  setToasts((list) => list.filter((x) => x.id !== t.id))
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>

      <Sheet
        open={!!confirmState}
        onClose={() => closeConfirm(false)}
        title={confirmState?.title ?? ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => closeConfirm(false)}>
              Cancelar
            </Button>
            <Button
              variant={confirmState?.danger ? 'danger' : 'primary'}
              onClick={() => closeConfirm(true)}
              data-autofocus
            >
              {confirmState?.confirmLabel ?? 'Aceptar'}
            </Button>
          </>
        }
      >
        {confirmState?.message && <div className="sheet__text">{confirmState.message}</div>}
      </Sheet>

      <Sheet
        open={!!promptState}
        onClose={() => closePrompt(null)}
        title={promptState?.title ?? ''}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => closePrompt(null)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" form="ui-prompt-form" disabled={!promptValue.trim()}>
              {promptState?.confirmLabel ?? 'Guardar'}
            </Button>
          </>
        }
      >
        <form
          id="ui-prompt-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (promptValue.trim()) closePrompt(promptValue.trim())
          }}
        >
          {promptState?.message && <div className="sheet__text">{promptState.message}</div>}
          <TextField
            label={promptState?.label ?? ''}
            value={promptValue}
            type={promptState?.inputType ?? 'text'}
            autoComplete={promptState?.inputType === 'password' ? 'current-password' : 'off'}
            placeholder={promptState?.placeholder}
            maxLength={promptState?.maxLength ?? 80}
            onChange={(event) => setPromptValue(event.target.value)}
            enterKeyHint="done"
            data-autofocus
          />
        </form>
      </Sheet>
    </UiContext.Provider>
  )
}

export function useUi(): UiApi {
  const api = useContext(UiContext)
  if (!api) throw new Error('useUi debe usarse dentro de UiProvider')
  return api
}
