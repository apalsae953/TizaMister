import { describe, expect, it } from 'vitest'
import { autofill } from './autofill'
import { buildFormation } from './formations'
import { lineupFromSystem } from './lineupOps'
import type { Player, PlayerStatus, PositionGroup } from './types'

let seq = 0
const player = (position: PositionGroup, number: number | null, status: PlayerStatus = 'ok'): Player => ({
  id: `p${++seq}`,
  name: `Jugador ${seq}`,
  number,
  position,
  role: '',
  status,
  foot: null,
  notes: '',
  createdAt: null,
  updatedAt: null,
})

describe('autofill', () => {
  it('pone al portero disponible en la portería y cada uno en su línea', () => {
    const squad = [
      player('DEF', 2),
      player('POR', 13, 'injured'),
      player('POR', 1),
      player('DEF', 3),
      player('DEF', 4),
      player('DEF', 5),
      player('MED', 6),
      player('MED', 8),
      player('MED', 10),
      player('DEL', 7),
      player('DEL', 9),
      player('DEL', 11),
      player('MED', 14),
    ]
    const empty = lineupFromSystem(buildFormation('f11', '4-3-3'))
    const result = autofill(empty.slots, squad)
    const byId = new Map(squad.map((p) => [p.id, p]))

    expect(byId.get(result.slots[0].playerId!)?.number).toBe(1)
    expect(result.slots.every((s) => s.playerId)).toBe(true)
    // el lesionado no se convoca y el que sobra va al banquillo
    const injured = squad.find((p) => p.status === 'injured')!
    expect(result.bench).not.toContain(injured.id)
    expect(result.bench.map((id) => byId.get(id)?.number)).toEqual([14])
  })

  it('si faltan jugadores de una posición rellena con otros disponibles', () => {
    const squad = [player('POR', 1), player('MED', 8), player('MED', 6)]
    const empty = lineupFromSystem(buildFormation('f5', '2-2'))
    const result = autofill(empty.slots, squad)
    expect(result.slots.filter((s) => s.playerId).length).toBe(3)
  })
})
