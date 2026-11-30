import { describe, expect, it } from 'vitest'
import {
  addToBench,
  applySystem,
  assignPlayer,
  benchToPitch,
  clearPitch,
  dragSlot,
  lineupFromSystem,
  locatePlayer,
  moveSlot,
  removeFromLineup,
  removeSlot,
  sanitize,
  setCaptain,
  slotToBench,
  swapSlots,
} from './lineupOps'
import type { LineupState, Slot } from './types'

const slot = (id: string, playerId: string | null, x = 50, y = 50, label = 'MC'): Slot => ({
  id,
  x,
  y,
  label,
  playerId,
})

// Alineación pequeña de ejemplo: portero, dos centrales y un hueco vacío; dos suplentes
const base = (): LineupState => ({
  slots: [
    slot('s0', 'gk', 50, 90, 'POR'),
    slot('s1', 'a', 30, 70, 'DFC'),
    slot('s2', 'b', 70, 70, 'DFC'),
    slot('s3', null, 50, 40, 'MC'),
  ],
  bench: ['c', 'd'],
  captainId: null,
})

describe('lineupFromSystem', () => {
  it('crea huecos vacíos con ids estables', () => {
    const state = lineupFromSystem([
      { x: 50, y: 90, label: 'POR' },
      { x: 50, y: 50, label: 'MC' },
    ])
    expect(state.slots.map((s) => s.id)).toEqual(['s0', 's1'])
    expect(state.slots.every((s) => s.playerId === null)).toBe(true)
    expect(state.bench).toEqual([])
  })
})

describe('moveSlot', () => {
  it('mueve el hueco y lo mantiene dentro del campo', () => {
    const moved = moveSlot(base(), 's1', 120, -5)
    const s1 = moved.slots.find((s) => s.id === 's1')!
    expect(s1.x).toBeLessThanOrEqual(97)
    expect(s1.y).toBeGreaterThanOrEqual(3)
    expect(s1.playerId).toBe('a')
  })
})

describe('swapSlots', () => {
  it('intercambia jugadores y deja las posiciones donde estaban', () => {
    const swapped = swapSlots(base(), 's1', 's2')
    expect(swapped.slots[1]).toMatchObject({ x: 30, playerId: 'b' })
    expect(swapped.slots[2]).toMatchObject({ x: 70, playerId: 'a' })
  })

  it('mover a un hueco vacío deja libre el de origen', () => {
    const swapped = swapSlots(base(), 's1', 's3')
    expect(swapped.slots[1].playerId).toBeNull()
    expect(swapped.slots[3].playerId).toBe('a')
  })
})

describe('slotToBench', () => {
  it('manda al jugador al final del banquillo y su ficha sale del campo', () => {
    const next = slotToBench(base(), 's1')
    expect(next.slots.map((s) => s.id)).toEqual(['s0', 's2', 's3'])
    expect(next.bench).toEqual(['c', 'd', 'a'])
  })
})

describe('dragSlot', () => {
  it('una ficha que entra en la portería pasa a ser el portero', () => {
    const next = dragSlot(base(), 's1', 50, 93)
    expect(next.slots[1]).toMatchObject({ x: 50, y: 93, label: 'POR', playerId: 'a' })
  })

  it('el portero que sale de la portería deja de serlo', () => {
    const next = dragSlot(base(), 's0', 50, 45)
    expect(next.slots[0].label).toBe('MC')
  })

  it('si se mueve dentro de su zona conserva su demarcación', () => {
    expect(dragSlot(base(), 's1', 40, 75).slots[1].label).toBe('DFC')
    const withMco: LineupState = { ...base(), slots: [slot('s0', 'a', 50, 40, 'MCO')] }
    expect(dragSlot(withMco, 's0', 46, 44).slots[0].label).toBe('MCO')
  })

  it('si cambia de línea o de banda toma la demarcación de la zona nueva', () => {
    expect(dragSlot(base(), 's1', 12, 74).slots[1].label).toBe('LI')
    expect(dragSlot(base(), 's1', 88, 50).slots[1].label).toBe('MD')
    expect(dragSlot(base(), 's1', 50, 20).slots[1].label).toBe('DC')
  })
})

describe('removeSlot', () => {
  it('quita la ficha y la capitanía de su jugador', () => {
    const next = removeSlot(setCaptain(base(), 'a'), 's1')
    expect(next.slots.some((s) => s.id === 's1')).toBe(false)
    expect(locatePlayer(next, 'a').where).toBe('out')
    expect(next.captainId).toBeNull()
  })
})

describe('assignPlayer', () => {
  it('desde el banquillo a un hueco ocupado hace el cambio en el mismo puesto del banquillo', () => {
    const next = assignPlayer(base(), 'd', 's1')
    expect(next.slots[1].playerId).toBe('d')
    expect(next.bench).toEqual(['c', 'a'])
  })

  it('desde el banquillo a un hueco vacío lo saca del banquillo', () => {
    const next = assignPlayer(base(), 'c', 's3')
    expect(next.slots[3].playerId).toBe('c')
    expect(next.bench).toEqual(['d'])
  })

  it('entre dos huecos intercambia', () => {
    const next = assignPlayer(base(), 'a', 's2')
    expect(next.slots[2].playerId).toBe('a')
    expect(next.slots[1].playerId).toBe('b')
  })

  it('un no convocado a un hueco ocupado manda al titular al banquillo', () => {
    const next = assignPlayer(base(), 'z', 's1')
    expect(next.slots[1].playerId).toBe('z')
    expect(next.bench).toEqual(['c', 'd', 'a'])
  })
})

describe('benchToPitch', () => {
  it('ocupa el hueco libre más cercano y lo coloca donde se soltó', () => {
    const next = benchToPitch(base(), 'c', 40, 30)!
    const s3 = next.slots.find((s) => s.id === 's3')!
    expect(s3).toMatchObject({ playerId: 'c', x: 40, y: 30 })
    expect(next.bench).toEqual(['d'])
  })

  it('devuelve null si no hay huecos libres y no caben más fichas', () => {
    const full = assignPlayer(base(), 'c', 's3')
    expect(benchToPitch(full, 'd', 40, 30)).toBeNull()
    expect(benchToPitch(full, 'd', 40, 30, 4)).toBeNull()
  })

  it('si caben más fichas, crea una nueva donde se suelta', () => {
    const full = assignPlayer(base(), 'c', 's3')
    const next = benchToPitch(full, 'd', 50, 93, 11)!
    expect(next.slots).toHaveLength(5)
    expect(next.slots[4]).toMatchObject({ id: 's4', x: 50, y: 93, label: 'POR', playerId: 'd' })
    expect(next.bench).toEqual([])
  })

  it('con el campo vacío crea la primera ficha', () => {
    const empty: LineupState = { slots: [], bench: [], captainId: null }
    const next = benchToPitch(empty, 'z', 30, 20, 11)!
    expect(next.slots).toEqual([{ id: 's0', x: 30, y: 20, label: 'DC', playerId: 'z' }])
  })

  it('no hace nada con un jugador que ya está en el campo', () => {
    expect(benchToPitch(base(), 'a', 40, 30, 11)).toBeNull()
  })
})

describe('convocatoria', () => {
  it('addToBench añade a un no convocado y saca al banquillo a un titular', () => {
    expect(addToBench(base(), 'z').bench).toEqual(['c', 'd', 'z'])
    const fromPitch = addToBench(base(), 'a')
    expect(fromPitch.slots.some((s) => s.playerId === 'a')).toBe(false)
    expect(fromPitch.bench).toContain('a')
  })

  it('removeFromLineup lo quita de donde esté (con su ficha) y le quita la capitanía', () => {
    const withCaptain = setCaptain(base(), 'a')
    const next = removeFromLineup(withCaptain, 'a')
    expect(locatePlayer(next, 'a').where).toBe('out')
    expect(next.slots).toHaveLength(3)
    expect(next.captainId).toBeNull()
    expect(removeFromLineup(base(), 'c').bench).toEqual(['d'])
  })

  it('clearPitch manda a todos los titulares al banquillo', () => {
    const next = clearPitch(base())
    expect(next.slots.every((s) => s.playerId === null)).toBe(true)
    expect(next.bench).toEqual(['c', 'd', 'gk', 'a', 'b'])
  })
})

describe('applySystem', () => {
  it('mantiene al portero en la portería y coloca al resto en el hueco más cercano', () => {
    const next = applySystem(base(), [
      { x: 50, y: 92, label: 'POR' },
      { x: 50, y: 30, label: 'DC' },
      { x: 25, y: 72, label: 'LI' },
      { x: 75, y: 72, label: 'LD' },
    ])
    expect(next.slots[0]).toMatchObject({ label: 'POR', playerId: 'gk' })
    expect(next.slots[2].playerId).toBe('a')
    expect(next.slots[3].playerId).toBe('b')
    expect(next.slots[1].playerId).toBeNull()
  })

  it('si el sistema tiene menos huecos, los que sobran van al banquillo', () => {
    const next = applySystem(base(), [
      { x: 50, y: 92, label: 'POR' },
      { x: 30, y: 70, label: 'DFC' },
    ])
    expect(next.slots.map((s) => s.playerId)).toEqual(['gk', 'a'])
    expect(next.bench).toEqual(['c', 'd', 'b'])
  })
})

describe('sanitize', () => {
  it('elimina jugadores que ya no existen y duplicados', () => {
    const dirty: LineupState = {
      slots: [slot('s0', 'gk'), slot('s1', 'borrado'), slot('s2', 'gk')],
      bench: ['c', 'c', 'gk', 'otro-borrado'],
      captainId: 'borrado',
    }
    const clean = sanitize(dirty, new Set(['gk', 'c']))
    expect(clean.slots.map((s) => s.playerId)).toEqual(['gk', null, null])
    expect(clean.bench).toEqual(['c'])
    expect(clean.captainId).toBeNull()
  })

  it('devuelve el mismo objeto si no hay nada que limpiar', () => {
    const state = base()
    expect(sanitize(state, new Set(['gk', 'a', 'b', 'c', 'd']))).toBe(state)
  })
})
