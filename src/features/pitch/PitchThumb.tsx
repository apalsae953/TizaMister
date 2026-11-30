import { memo } from 'react'
import type { Rival, SystemSlot } from '../../domain/types'

interface PitchThumbProps {
  slots: (SystemSlot & { playerId?: string | null })[]
  /** Si se pasa, los huecos ocupados se pintan con este color */
  color?: string
  /** Fichas del rival (opcional) */
  rivals?: Rival[]
  rivalColor?: string
  className?: string
}

/** Miniatura del campo con puntos: para listas de alineaciones y sistemas */
export const PitchThumb = memo(function PitchThumb({ slots, color, rivals, rivalColor, className = '' }: PitchThumbProps) {
  return (
    <svg className={`thumb ${className}`} viewBox="0 0 68 105" aria-hidden="true" focusable="false">
      <rect x="0" y="0" width="68" height="105" rx="5" className="thumb__grass" />
      <g className="thumb__lines">
        <rect x="4" y="4" width="60" height="97" rx="1" />
        <line x1="4" y1="52.5" x2="64" y2="52.5" />
        <circle cx="34" cy="52.5" r="8" />
        <rect x="16" y="4" width="36" height="15" />
        <rect x="16" y="86" width="36" height="15" />
      </g>
      {rivals?.map((r) => (
        <circle
          key={r.id}
          cx={(r.x / 100) * 68}
          cy={(r.y / 100) * 105}
          r={4.2}
          className="thumb__dot"
          style={{ fill: rivalColor }}
        />
      ))}
      {slots.map((s, i) => {
        const filled = s.playerId !== undefined ? !!s.playerId : true
        return (
          <circle
            key={i}
            cx={(s.x / 100) * 68}
            cy={(s.y / 100) * 105}
            r={4.6}
            className={filled ? 'thumb__dot' : 'thumb__dot thumb__dot--empty'}
            style={filled && color ? { fill: color } : undefined}
          />
        )
      })}
    </svg>
  )
})
