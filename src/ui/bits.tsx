import type { ReactNode } from 'react'
import { initials } from '../lib/format'

/** Escudo del equipo: círculo con sus colores e iniciales */
export function Crest({ name, color, ink, size = 36 }: { name: string; color: string; ink: string; size?: number }) {
  return (
    <span
      className="crest"
      style={{ width: size, height: size, background: color, color: ink, fontSize: size * 0.4 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  )
}

/** Estado vacío con un dibujo de pizarra, texto y acción */
export function EmptyState({
  title,
  children,
  action,
  art = 'pitch',
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  art?: 'pitch' | 'players' | 'search'
}) {
  return (
    <div className="empty">
      <svg className="empty__art" viewBox="0 0 120 80" aria-hidden="true">
        <rect x="6" y="6" width="108" height="68" rx="6" className="empty__line" />
        <line x1="60" y1="6" x2="60" y2="74" className="empty__line" />
        <circle cx="60" cy="40" r="12" className="empty__line" />
        {art === 'pitch' && (
          <>
            <circle cx="32" cy="28" r="4" className="empty__dot" />
            <circle cx="32" cy="52" r="4" className="empty__dot" />
            <circle cx="84" cy="40" r="4" className="empty__dot empty__dot--accent" />
            <path d="M38 30 Q 60 18 78 36" className="empty__arrow" />
          </>
        )}
        {art === 'players' && (
          <>
            <circle cx="40" cy="40" r="5" className="empty__dot" />
            <circle cx="80" cy="28" r="5" className="empty__dot" />
            <circle cx="80" cy="52" r="5" className="empty__dot empty__dot--accent" />
          </>
        )}
        {art === 'search' && <circle cx="60" cy="40" r="4" className="empty__dot empty__dot--accent" />}
      </svg>
      <h3 className="empty__title">{title}</h3>
      {children && <div className="empty__text">{children}</div>}
      {action && <div className="empty__action">{action}</div>}
    </div>
  )
}

export function Spinner({ label = 'Cargando' }: { label?: string }) {
  return <span className="spinner" role="status" aria-label={label} />
}

/** Pantalla de carga a toda página */
export function FullScreenLoader() {
  return (
    <div className="fullscreen-loader">
      <Spinner />
    </div>
  )
}

/** Título pequeño en mayúsculas para separar secciones */
export function Eyebrow({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="eyebrow">
      <span>{children}</span>
      {aside}
    </div>
  )
}
