import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconButton } from './Button'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  /** Texto pequeño bajo el título */
  subtitle?: string
  children: ReactNode
  /** Botones fijos abajo (Guardar, Cancelar...) */
  footer?: ReactNode
  /** Ancho en escritorio */
  size?: 'sm' | 'md' | 'lg'
}

let openSheets = 0

/**
 * Hoja inferior en el móvil (se abre desde abajo, como en las apps nativas)
 * y diálogo centrado en pantallas grandes.
 */
export function Sheet({ open, onClose, title, subtitle, children, footer, size = 'md' }: SheetProps) {
  const [mounted, setMounted] = useState(open)
  const [visible, setVisible] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  // Montaje/desmontaje con animación de entrada y salida
  useEffect(() => {
    if (open) {
      setMounted(true)
      const frame = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)))
      return () => cancelAnimationFrame(frame)
    }
    setVisible(false)
    const timer = setTimeout(() => setMounted(false), 240)
    return () => clearTimeout(timer)
  }, [open])

  // Bloquea el scroll del fondo, cierra con Escape y devuelve el foco al cerrar
  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    openSheets += 1
    document.documentElement.classList.add('has-sheet')
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKey)
    const focusTimer = setTimeout(() => {
      const autofocus = panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')
      ;(autofocus ?? panelRef.current)?.focus({ preventScroll: true })
    }, 60)
    return () => {
      clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey)
      openSheets -= 1
      if (openSheets === 0) document.documentElement.classList.remove('has-sheet')
      previous?.focus?.({ preventScroll: true })
    }
  }, [open])

  if (!mounted) return null

  return createPortal(
    <div className={`sheet-root${visible ? ' is-visible' : ''}`}>
      <div className="sheet-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={`sheet sheet--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className="sheet__grip" aria-hidden="true" />
        <header className="sheet__head">
          <div>
            <h2 id={titleId} className="sheet__title">
              {title}
            </h2>
            {subtitle && <p className="sheet__subtitle">{subtitle}</p>}
          </div>
          <IconButton label="Cerrar" onClick={onClose} className="sheet__close">
            <X size={20} />
          </IconButton>
        </header>
        <div className="sheet__body">{children}</div>
        {footer && <footer className="sheet__foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
