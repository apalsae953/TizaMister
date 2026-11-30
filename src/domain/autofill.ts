import { LIMITS } from './limits'
import { groupForLabel, STATUS_INFO } from './positions'
import type { LineupState, Player, Slot } from './types'

/** Orden de preferencia: disponibles antes que dudas, luego por dorsal */
function byPreference(a: Player, b: Player): number {
  const statusDiff = (a.status === 'ok' ? 0 : 1) - (b.status === 'ok' ? 0 : 1)
  if (statusDiff !== 0) return statusDiff
  const na = a.number ?? 1000
  const nb = b.number ?? 1000
  if (na !== nb) return na - nb
  return a.name.localeCompare(b.name, 'es')
}

/**
 * Rellena una alineación con la plantilla: cada hueco con un jugador
 * disponible de su línea; si faltan, con cualquiera disponible. El resto de
 * disponibles va al banquillo y los lesionados/sancionados quedan fuera.
 */
export function autofill(slots: Slot[], players: Player[]): LineupState {
  const pool = players.filter((p) => STATUS_INFO[p.status].available).sort(byPreference)
  const take = (predicate: (p: Player) => boolean): string | null => {
    const index = pool.findIndex(predicate)
    if (index < 0) return null
    return pool.splice(index, 1)[0].id
  }

  const filled = slots.map((s) => ({ ...s, playerId: null as string | null }))

  // 1.ª pasada: cada hueco con alguien de su misma línea (porteros primero)
  const order = [...filled.keys()].sort((a, b) => Number(filled[b].label === 'POR') - Number(filled[a].label === 'POR'))
  for (const i of order) {
    const group = groupForLabel(filled[i].label)
    filled[i].playerId = take((p) => p.position === group)
  }

  // 2.ª pasada: huecos que siguen vacíos, con cualquier jugador de campo
  for (const i of order) {
    if (filled[i].playerId) continue
    const isKeeperSlot = filled[i].label === 'POR'
    filled[i].playerId = take((p) => isKeeperSlot || p.position !== 'POR') ?? take(() => true)
  }

  return {
    slots: filled,
    bench: pool.slice(0, LIMITS.bench).map((p) => p.id),
    captainId: null,
  }
}
