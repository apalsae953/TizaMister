import type { ReactNode } from 'react'
import { Sheet } from '../../ui/Sheet'

export interface MenuItem {
  icon: ReactNode
  label: string
  hint?: string
  onClick: () => void
  danger?: boolean
}

/** Menú de acciones en hoja inferior (más cómodo que un desplegable en el móvil) */
export function MenuSheet({
  open,
  onClose,
  title,
  items,
}: {
  open: boolean
  onClose: () => void
  title: string
  items: MenuItem[]
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} size="sm">
      <div className="actions">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            className={`action${item.danger ? ' action--danger' : ''}`}
            onClick={() => {
              onClose()
              item.onClick()
            }}
          >
            <span className="action__icon">{item.icon}</span>
            <span className="action__text">
              <span>{item.label}</span>
              {item.hint && <small>{item.hint}</small>}
            </span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}
