import type { ReactNode } from 'react'
import { POSITION_GROUPS, STATUS_INFO } from '../../domain/positions'
import type { Player, Team } from '../../domain/types'
import { playerLabel } from '../../lib/format'
import { MiniDisc } from '../pitch/Token'

const GROUP_LABEL = Object.fromEntries(POSITION_GROUPS.map((g) => [g.id, g.label]))
const FOOT_LABEL = { R: 'Diestro', L: 'Zurdo', B: 'Ambidiestro' } as const

/** Pastilla con el estado del jugador (solo si no está disponible del todo) */
export function StatusPill({ player }: { player: Player }) {
  if (player.status === 'ok') return null
  return <span className={`pill pill--${player.status}`}>{STATUS_INFO[player.status].label}</span>
}

interface PlayerRowProps {
  player: Player
  team: Team
  /** Texto secundario; por defecto, demarcación y pie */
  sub?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  dimmed?: boolean
}

/** Fila de jugador reutilizable (plantilla, selector, convocatoria) */
export function PlayerRow({ player, team, sub, trailing, onClick, dimmed }: PlayerRowProps) {
  const shirt = player.position === 'POR' ? team.gkColor : team.shirtColor
  const ink = player.position === 'POR' ? '#111111' : team.numberColor
  const detail =
    sub ??
    [player.role || GROUP_LABEL[player.position], player.foot ? FOOT_LABEL[player.foot] : ''].filter(Boolean).join(' · ')
  const content = (
    <>
      <MiniDisc player={player} shirt={shirt} ink={ink} size={36} />
      <span className="prow__main">
        <span className="prow__name">{playerLabel(player)}</span>
        <span className="prow__sub">{detail}</span>
      </span>
      <StatusPill player={player} />
      {trailing}
    </>
  )
  if (onClick) {
    return (
      <button type="button" className={`prow prow--button${dimmed ? ' prow--dimmed' : ''}`} onClick={onClick}>
        {content}
      </button>
    )
  }
  return <div className={`prow${dimmed ? ' prow--dimmed' : ''}`}>{content}</div>
}
