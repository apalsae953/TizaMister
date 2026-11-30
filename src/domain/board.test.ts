import { describe, expect, it } from 'vitest'
import { addRival, freeSpot, mirror, moveRival, nextNumber, pickPlayerFor, removeRival, setRivalNumber } from './board'
import type { LineupState, Player, Rival } from './types'
import { labelAfterMove, zoneLabel } from './zones'

const player = (id: string, number: number | null, position: Player['position'], status: Player['status'] = 'ok'): Player => ({
  id,
  name: '',
  number,
  position,
  role: '',
  status,
  foot: null,
  notes: '',
  createdAt: null,
  updatedAt: null,
})

describe('zoneLabel', () => {
  it('da la demarcación según la línea y la banda', () => {
    expect(zoneLabel(50, 92)).toBe('POR')
    expect(zoneLabel(10, 92)).toBe('LI')
    expect(zoneLabel(50, 70)).toBe('DFC')
    expect(zoneLabel(90, 70)).toBe('LD')
    expect(zoneLabel(15, 50)).toBe('MI')
    expect(zoneLabel(50, 50)).toBe('MC')
    expect(zoneLabel(85, 50)).toBe('MD')
    expect(zoneLabel(20, 20)).toBe('EI')
    expect(zoneLabel(50, 20)).toBe('DC')
    expect(zoneLabel(80, 20)).toBe('ED')
  })
})

describe('labelAfterMove', () => {
  it('conserva las demarcaciones de sala, que no tienen banda', () => {
    expect(labelAfterMove('ALA', 85, 50)).toBe('ALA')
  })

  it('el portero que sale de la portería deja de serlo', () => {
    expect(labelAfterMove('POR', 50, 70)).toBe('DFC')
  })
})

describe('nextNumber', () => {
  it('reserva el 1 para el portero', () => {
    expect(nextNumber([], true)).toBe(1)
    expect(nextNumber([], false)).toBe(2)
    expect(nextNumber([1], true)).toBe(2)
  })

  it('usa el primer dorsal libre', () => {
    expect(nextNumber([2, 3, 5, null], false)).toBe(4)
  })

  it('si no queda otro, da el 1; si están todos, ninguno', () => {
    const all = Array.from({ length: 98 }, (_, i) => i + 2)
    expect(nextNumber(all, false)).toBe(1)
    expect(nextNumber([1, ...all], false)).toBeNull()
  })
})

describe('pickPlayerFor', () => {
  const players = [
    player('gk', 1, 'POR'),
    player('def', 4, 'DEF'),
    player('mid', 8, 'MED'),
    player('hurt', 5, 'DEF', 'injured'),
    player('bench', 3, 'DEF'),
  ]
  const state: LineupState = { slots: [], bench: ['bench'], captainId: null }

  it('elige a un no convocado de esa línea', () => {
    expect(pickPlayerFor(players, state, 'DEF')?.id).toBe('def')
    expect(pickPlayerFor(players, state, 'POR')?.id).toBe('gk')
  })

  it('si no hay de esa línea, otro de campo (nunca el portero)', () => {
    expect(pickPlayerFor(players, state, 'DEL')?.id).toBe('def')
    const onlyKeeper = [player('gk', 1, 'POR')]
    expect(pickPlayerFor(onlyKeeper, state, 'MED')).toBeNull()
  })

  it('no usa lesionados ni a quien ya está convocado', () => {
    const busy: LineupState = {
      slots: [{ id: 's0', x: 50, y: 70, label: 'DFC', playerId: 'def' }],
      bench: ['bench'],
      captainId: null,
    }
    expect(pickPlayerFor(players, busy, 'DEF')?.id).toBe('mid')
  })
})

describe('fichas del rival', () => {
  it('añade fichas con dorsal y respeta el máximo', () => {
    const one = addRival([], 50, 40, 11)!
    expect(one).toEqual([{ id: 'r0', x: 50, y: 40, number: 2 }])
    const keeper = addRival(one, 50, 8, 11)!
    expect(keeper[1].number).toBe(1)
    expect(addRival(keeper, 50, 50, 2)).toBeNull()
  })

  it('mueve, cambia el dorsal y quita', () => {
    const rivals: Rival[] = [{ id: 'r0', x: 50, y: 40, number: 9 }]
    expect(moveRival(rivals, 'r0', 120, -4)[0]).toMatchObject({ x: 97, y: 3 })
    expect(setRivalNumber(rivals, 'r0', 10)[0].number).toBe(10)
    expect(setRivalNumber(rivals, 'r0', 150)[0].number).toBeNull()
    expect(removeRival(rivals, 'r0')).toEqual([])
  })
})

describe('freeSpot y mirror', () => {
  it('salta las posiciones que ya tienen ficha', () => {
    const spot = freeSpot([{ x: 50, y: 90 }], [
      { x: 50, y: 90 },
      { x: 30, y: 70 },
    ])
    expect(spot).toEqual({ x: 30, y: 70 })
  })

  it('refleja las posiciones para el rival', () => {
    expect(mirror([{ x: 20, y: 90 }])).toEqual([{ x: 80, y: 10 }])
  })
})
