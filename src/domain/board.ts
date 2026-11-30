import { locatePlayer } from './lineupOps'
import { STATUS_INFO } from './positions'
import type { LineupState, Player, PositionGroup, Rival } from './types'
import { clampCoord, inRivalKeeperZone } from './zones'

// ---------------------------------------------------------------------------
// Pizarra libre: fichas nuevas de "Tu equipo" y del "Rival" que se arrastran
// desde abajo al campo. Operaciones puras, igual que en lineupOps.
// ---------------------------------------------------------------------------

/** Color inicial de las fichas del rival (azul, contrasta con el rojo por defecto) */
export const DEFAULT_RIVAL_COLOR = '#0b4ea2'

type Point = { x: number; y: number }

/** Primer dorsal libre. El 1 se reserva para el portero */
export function nextNumber(used: Iterable<number | null>, keeper: boolean): number | null {
  const taken = new Set<number>()
  for (const n of used) if (n != null) taken.add(n)
  if (keeper && !taken.has(1)) return 1
  for (let n = 2; n <= 99; n++) if (!taken.has(n)) return n
  return taken.has(1) ? null : 1
}

/**
 * Jugador de la plantilla que todavía no está en esta alineación, para la
 * ficha nueva de "Tu equipo". Mejor si es de la línea donde se suelta; nunca
 * un portero para jugar en el campo. null si no queda nadie (se crea uno).
 */
export function pickPlayerFor(players: Player[], state: LineupState, group: PositionGroup): Player | null {
  const free = players
    .filter((p) => STATUS_INFO[p.status].available && locatePlayer(state, p.id).where === 'out')
    .sort((a, b) => (a.number ?? 1000) - (b.number ?? 1000))
  return free.find((p) => p.position === group) ?? free.find((p) => group === 'POR' || p.position !== 'POR') ?? null
}

/** Primera posición de la lista que no tenga ya una ficha encima */
export function freeSpot(occupied: Point[], candidates: Point[]): Point {
  const clear = candidates.find((c) => occupied.every((o) => Math.hypot(o.x - c.x, o.y - c.y) > 8))
  if (clear) return clear
  // Todo ocupado: cerca del centro, un poco desplazada para que se vea
  const k = occupied.length % 5
  return { x: 38 + k * 6, y: 50 }
}

/** Posiciones de un sistema vistas desde el rival (ataca hacia abajo) */
export function mirror(points: Point[]): Point[] {
  return points.map((p) => ({ x: 100 - p.x, y: 100 - p.y }))
}

function nextRivalId(rivals: Rival[]): string {
  const used = new Set(rivals.map((r) => r.id))
  let i = rivals.length
  while (used.has(`r${i}`)) i++
  return `r${i}`
}

/** Añade una ficha del rival. null si ya tiene a todos en el campo */
export function addRival(rivals: Rival[], x: number, y: number, max: number): Rival[] | null {
  if (rivals.length >= max) return null
  const cx = clampCoord(x)
  const cy = clampCoord(y)
  const number = nextNumber(
    rivals.map((r) => r.number),
    inRivalKeeperZone(cx, cy),
  )
  return [...rivals, { id: nextRivalId(rivals), x: cx, y: cy, number }]
}

export function moveRival(rivals: Rival[], id: string, x: number, y: number): Rival[] {
  return rivals.map((r) => (r.id === id ? { ...r, x: clampCoord(x), y: clampCoord(y) } : r))
}

export function removeRival(rivals: Rival[], id: string): Rival[] {
  return rivals.filter((r) => r.id !== id)
}

export function setRivalNumber(rivals: Rival[], id: string, number: number | null): Rival[] {
  const clean = number != null && Number.isInteger(number) && number >= 0 && number <= 99 ? number : null
  return rivals.map((r) => (r.id === id ? { ...r, number: clean } : r))
}
