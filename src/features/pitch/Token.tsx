import { memo, type KeyboardEvent, type PointerEvent } from 'react'
import { STATUS_INFO } from '../../domain/positions'
import type { Player, Rival, Slot } from '../../domain/types'
import { initials, playerLabel, shortName } from '../../lib/format'

export type TokenState = 'idle' | 'dragging' | 'target' | 'selected'

interface TokenProps {
  slot: Slot
  player: Player | null
  shirt: string
  ink: string
  captain?: boolean
  state?: TokenState
  /** Dorsal/nombre ocultos (p. ej. en el editor de sistemas) */
  bare?: boolean
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void
  onActivate?: () => void
  onNudge?: (dx: number, dy: number) => void
}

/** Ficha de un jugador (o hueco vacío) sobre el campo */
export const Token = memo(function Token({
  slot,
  player,
  shirt,
  ink,
  captain,
  state = 'idle',
  bare,
  onPointerDown,
  onActivate,
  onNudge,
}: TokenProps) {
  const empty = !slot.playerId
  const status = player ? STATUS_INFO[player.status] : null

  // Teclado: Enter/Espacio abre opciones; flechas mueven la ficha
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onActivate?.()
      return
    }
    const step = event.shiftKey ? 5 : 1
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const move = moves[event.key]
    if (move && onNudge) {
      event.preventDefault()
      onNudge(move[0], move[1])
    }
  }

  const label = empty
    ? `Hueco libre, ${slot.label}`
    : `${player ? playerLabel(player) : 'Jugador'}${player?.number != null ? `, dorsal ${player.number}` : ''}, ${slot.label}${captain ? ', capitán' : ''}`
  // Debajo: nombre y posición ("Unai POR"); sin nombre, solo la posición
  const name = player?.name.trim() ? shortName(player.name, 10) : ''

  return (
    <div
      className={`token token--${state}${empty ? ' token--empty' : ''}`}
      style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
      data-drop="slot"
      data-slot-id={slot.id}
      role="button"
      tabIndex={0}
      aria-label={label}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      {empty || bare ? (
        <span className="token__disc token__disc--empty">
          <span className="token__role">{slot.label}</span>
        </span>
      ) : (
        <>
          <span className="token__disc" style={{ background: shirt, color: ink }}>
            <span className="token__num">{player ? (player.number ?? initials(player.name)) : '·'}</span>
            {captain && <span className="token__badge token__badge--captain">C</span>}
            {status && !status.available && <span className="token__badge token__badge--out">!</span>}
            {player?.status === 'doubt' && <span className="token__badge token__badge--doubt">?</span>}
          </span>
          <span className="token__name">
            {name && <span className="token__who">{name}</span>}
            <span className="token__pos">{slot.label}</span>
          </span>
        </>
      )}
    </div>
  )
})

interface RivalTokenProps {
  rival: Rival
  shirt: string
  ink: string
  state?: TokenState
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void
  onActivate?: () => void
  onNudge?: (dx: number, dy: number) => void
}

/** Ficha del rival: solo el dorsal, con su color */
export const RivalToken = memo(function RivalToken({ rival, shirt, ink, state = 'idle', onPointerDown, onActivate, onNudge }: RivalTokenProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onActivate?.()
      return
    }
    const step = event.shiftKey ? 5 : 1
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const move = moves[event.key]
    if (move && onNudge) {
      event.preventDefault()
      onNudge(move[0], move[1])
    }
  }
  return (
    <div
      className={`token token--rival token--${state}`}
      style={{ left: `${rival.x}%`, top: `${rival.y}%` }}
      role="button"
      tabIndex={0}
      aria-label={`Rival${rival.number != null ? `, dorsal ${rival.number}` : ''}`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <span className="token__disc" style={{ background: shirt, color: ink }}>
        <span className="token__num">{rival.number ?? ''}</span>
      </span>
    </div>
  )
})

/** Disco pequeño con el dorsal (listas, banquillo) */
export function MiniDisc({ player, shirt, ink, size = 30 }: { player: Player; shirt: string; ink: string; size?: number }) {
  return (
    <span className="mini-disc" style={{ background: shirt, color: ink, width: size, height: size, fontSize: size * 0.44 }}>
      {player.number ?? initials(player.name)}
    </span>
  )
}
