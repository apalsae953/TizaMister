import { LIMITS } from './limits'
import { groupForLabel } from './positions'
import type { LineupState, Slot, SystemSlot } from './types'
import { clampCoord, labelAfterMove, zoneLabel } from './zones'

// ---------------------------------------------------------------------------
// Operaciones puras sobre una alineación. Nunca modifican el estado recibido:
// siempre devuelven uno nuevo (así funciona deshacer/rehacer).
//
// La pizarra es libre: cada jugador del campo es una ficha. Si un jugador sale
// del campo (al banquillo o fuera), su ficha desaparece. Los huecos vacíos
// solo aparecen al aplicar un sistema, como guía para colocar a los jugadores.
// ---------------------------------------------------------------------------

function mapSlots(state: LineupState, fn: (slot: Slot) => Slot): LineupState {
  return { ...state, slots: state.slots.map(fn) }
}

/** Id libre para una ficha nueva (s0, s1, s2...) */
function nextSlotId(slots: Slot[]): string {
  const used = new Set(slots.map((s) => s.id))
  let i = slots.length
  while (used.has(`s${i}`)) i++
  return `s${i}`
}

export type PlayerLocation =
  | { where: 'slot'; slot: Slot }
  | { where: 'bench'; index: number }
  | { where: 'out' }

/** ¿Dónde está un jugador? En el campo, en el banquillo o fuera de la convocatoria */
export function locatePlayer(state: LineupState, playerId: string): PlayerLocation {
  const slot = state.slots.find((s) => s.playerId === playerId)
  if (slot) return { where: 'slot', slot }
  const index = state.bench.indexOf(playerId)
  if (index >= 0) return { where: 'bench', index }
  return { where: 'out' }
}

/** Alineación vacía a partir de las posiciones de un sistema */
export function lineupFromSystem(system: SystemSlot[]): LineupState {
  return {
    slots: system.map((s, i) => ({ id: `s${i}`, x: s.x, y: s.y, label: s.label, playerId: null })),
    bench: [],
    captainId: null,
  }
}

/** Mueve un hueco (con su jugador) a otra posición del campo */
export function moveSlot(state: LineupState, slotId: string, x: number, y: number): LineupState {
  return mapSlots(state, (s) => (s.id === slotId ? { ...s, x: clampCoord(x), y: clampCoord(y) } : s))
}

/**
 * Mueve una ficha arrastrada y actualiza su demarcación si cambia de zona:
 * en la portería pasa a ser el portero (cambia de color), en la banda
 * izquierda de la defensa es LI, en ataque DC... (ver labelAfterMove).
 */
export function dragSlot(state: LineupState, slotId: string, x: number, y: number): LineupState {
  const moved = moveSlot(state, slotId, x, y)
  const slot = moved.slots.find((s) => s.id === slotId)
  if (!slot) return state
  const label = labelAfterMove(slot.label, slot.x, slot.y)
  if (label === slot.label) return moved
  return mapSlots(moved, (s) => (s.id === slotId ? { ...s, label } : s))
}

/** Quita una ficha del campo (su jugador, si lo hay, queda fuera de la convocatoria) */
export function removeSlot(state: LineupState, slotId: string): LineupState {
  const slot = state.slots.find((s) => s.id === slotId)
  if (!slot) return state
  return {
    ...state,
    slots: state.slots.filter((s) => s.id !== slotId),
    captainId: slot.playerId && slot.playerId === state.captainId ? null : state.captainId,
  }
}

/** Intercambia los jugadores de dos huecos; las posiciones no se mueven */
export function swapSlots(state: LineupState, a: string, b: string): LineupState {
  if (a === b) return state
  const slotA = state.slots.find((s) => s.id === a)
  const slotB = state.slots.find((s) => s.id === b)
  if (!slotA || !slotB) return state
  return mapSlots(state, (s) => {
    if (s.id === a) return { ...s, playerId: slotB.playerId }
    if (s.id === b) return { ...s, playerId: slotA.playerId }
    return s
  })
}

/** Cambia la etiqueta de posición de un hueco (MC, DFC...) */
export function setSlotLabel(state: LineupState, slotId: string, label: string): LineupState {
  const clean = label.trim().toUpperCase().slice(0, 4)
  if (!clean) return state
  return mapSlots(state, (s) => (s.id === slotId ? { ...s, label: clean } : s))
}

/** Manda al banquillo al jugador de una ficha (la ficha sale del campo) */
export function slotToBench(state: LineupState, slotId: string): LineupState {
  const slot = state.slots.find((s) => s.id === slotId)
  if (!slot?.playerId) return state
  const playerId = slot.playerId
  return {
    ...state,
    slots: state.slots.filter((s) => s.id !== slotId),
    bench: [...state.bench.filter((id) => id !== playerId), playerId],
  }
}

/**
 * Pone a un jugador en un hueco, venga de donde venga:
 *  - desde otro hueco: se intercambian
 *  - desde el banquillo: el titular ocupa su sitio en el banquillo (cambio)
 *  - desde fuera de la convocatoria: el titular pasa al banquillo
 */
export function assignPlayer(state: LineupState, playerId: string, slotId: string): LineupState {
  const target = state.slots.find((s) => s.id === slotId)
  if (!target || target.playerId === playerId) return state
  const location = locatePlayer(state, playerId)

  if (location.where === 'slot') return swapSlots(state, location.slot.id, slotId)

  const occupant = target.playerId
  let bench = [...state.bench]
  if (location.where === 'bench') {
    if (occupant) bench[location.index] = occupant
    else bench.splice(location.index, 1)
  } else if (occupant) {
    bench = [...bench, occupant]
  }
  return {
    ...mapSlots(state, (s) => (s.id === slotId ? { ...s, playerId } : s)),
    bench,
  }
}

/**
 * Suelta en el campo a un jugador que no está en él (banquillo o fuera):
 * ocupa el hueco libre más cercano y lo coloca donde se soltó. Si no hay
 * huecos libres y caben más fichas (máximo `max`), crea una ficha nueva.
 * Devuelve null si el campo ya está completo.
 */
export function benchToPitch(
  state: LineupState,
  playerId: string,
  x: number,
  y: number,
  max = state.slots.length,
): LineupState | null {
  if (locatePlayer(state, playerId).where === 'slot') return null
  const free = state.slots.filter((s) => !s.playerId)
  if (free.length > 0) {
    const nearest = free.reduce((best, s) =>
      Math.hypot(s.x - x, s.y - y) < Math.hypot(best.x - x, best.y - y) ? s : best,
    )
    return dragSlot(assignPlayer(state, playerId, nearest.id), nearest.id, x, y)
  }
  if (state.slots.length >= max) return null
  const cx = clampCoord(x)
  const cy = clampCoord(y)
  return {
    ...state,
    slots: [...state.slots, { id: nextSlotId(state.slots), x: cx, y: cy, label: zoneLabel(cx, cy), playerId }],
    bench: state.bench.filter((id) => id !== playerId),
  }
}

/** Convoca a un jugador al banquillo (si estaba de titular, lo sienta) */
export function addToBench(state: LineupState, playerId: string): LineupState {
  const location = locatePlayer(state, playerId)
  if (location.where === 'slot') return slotToBench(state, location.slot.id)
  if (location.where === 'bench' || state.bench.length >= LIMITS.bench) return state
  return { ...state, bench: [...state.bench, playerId] }
}

/** Saca a un jugador de la convocatoria (del campo, con su ficha, o del banquillo) */
export function removeFromLineup(state: LineupState, playerId: string): LineupState {
  return {
    ...state,
    slots: state.slots.filter((s) => s.playerId !== playerId),
    bench: state.bench.filter((id) => id !== playerId),
    captainId: state.captainId === playerId ? null : state.captainId,
  }
}

/** Manda a todos los titulares al banquillo */
export function clearPitch(state: LineupState): LineupState {
  const starters = state.slots.flatMap((s) => (s.playerId ? [s.playerId] : []))
  return {
    ...state,
    slots: state.slots.map((s) => ({ ...s, playerId: null })),
    bench: [...state.bench, ...starters].slice(0, LIMITS.bench),
  }
}

export function setCaptain(state: LineupState, playerId: string | null): LineupState {
  return { ...state, captainId: playerId }
}

const isKeeper = (label: string) => label === 'POR'

/**
 * Cambia de sistema conservando a los jugadores: cada titular va al hueco
 * nuevo más cercano a donde estaba (el portero siempre a la portería).
 */
export function applySystem(state: LineupState, system: SystemSlot[]): LineupState {
  const fresh = lineupFromSystem(system).slots
  const occupied = state.slots.filter((s) => s.playerId)

  // Todas las parejas (titular, hueco nuevo) ordenadas por distancia.
  // Penaliza cambiar de línea (defensa → ataque) y, sobre todo, mover al portero.
  const pairs: { from: Slot; to: number; cost: number }[] = []
  for (const from of occupied) {
    fresh.forEach((to, index) => {
      const keeperPenalty = isKeeper(from.label) !== isKeeper(to.label) ? 1000 : 0
      const linePenalty = groupForLabel(from.label) !== groupForLabel(to.label) ? 12 : 0
      pairs.push({ from, to: index, cost: Math.hypot(from.x - to.x, from.y - to.y) + keeperPenalty + linePenalty })
    })
  }
  pairs.sort((a, b) => a.cost - b.cost)

  const usedSlots = new Set<number>()
  const placed = new Set<string>()
  for (const pair of pairs) {
    const playerId = pair.from.playerId!
    if (usedSlots.has(pair.to) || placed.has(playerId)) continue
    fresh[pair.to] = { ...fresh[pair.to], playerId }
    usedSlots.add(pair.to)
    placed.add(playerId)
  }

  // Los que no caben (sistema con menos huecos) se van al banquillo
  const leftovers = occupied.map((s) => s.playerId!).filter((id) => !placed.has(id))
  return { ...state, slots: fresh, bench: [...state.bench, ...leftovers].slice(0, LIMITS.bench) }
}

/**
 * Limpia referencias a jugadores borrados y duplicados. Si no hay nada que
 * cambiar devuelve el mismo objeto (para no provocar guardados innecesarios).
 */
export function sanitize(state: LineupState, validIds: Set<string>): LineupState {
  const seen = new Set<string>()
  let changed = false
  const slots = state.slots.map((s) => {
    if (!s.playerId) return s
    if (!validIds.has(s.playerId) || seen.has(s.playerId)) {
      changed = true
      return { ...s, playerId: null }
    }
    seen.add(s.playerId)
    return s
  })
  const bench = state.bench.filter((id) => {
    if (!validIds.has(id) || seen.has(id)) {
      changed = true
      return false
    }
    seen.add(id)
    return true
  })
  let captainId = state.captainId
  if (captainId && !seen.has(captainId)) {
    captainId = null
    changed = true
  }
  return changed ? { slots, bench, captainId } : state
}
