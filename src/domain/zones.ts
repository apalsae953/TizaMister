import { groupForLabel } from './positions'

// Zonas del campo para la pizarra libre. Coordenadas de 0 a 100:
//   x: 0 = banda izquierda, 100 = banda derecha
//   y: 0 = portería de arriba (ataque), 100 = portería propia (abajo)

const MIN = 3
const MAX = 97

/** Redondea a una décima y mantiene la ficha dentro del campo */
export function clampCoord(v: number): number {
  return Math.round(Math.min(MAX, Math.max(MIN, v)) * 10) / 10
}

/** ¿Está el punto delante de nuestra portería? Ahí la ficha hace de portero */
export function inKeeperZone(x: number, y: number): boolean {
  return y >= 86 && x >= 26 && x <= 74
}

/** Lo mismo para el rival, que defiende la portería de arriba */
export function inRivalKeeperZone(x: number, y: number): boolean {
  return y <= 14 && x >= 26 && x <= 74
}

/** Demarcación según la zona donde se suelta una ficha (línea y banda) */
export function zoneLabel(x: number, y: number): string {
  if (inKeeperZone(x, y)) return 'POR'
  const left = x < 28
  const right = x > 72
  if (y >= 62) return left ? 'LI' : right ? 'LD' : 'DFC'
  if (y >= 36) return left ? 'MI' : right ? 'MD' : 'MC'
  return x < 30 ? 'EI' : x > 70 ? 'ED' : 'DC'
}

type Side = 'L' | 'C' | 'R'
const LEFT = new Set(['LI', 'CAI', 'MI', 'EI'])
const RIGHT = new Set(['LD', 'CAD', 'MD', 'ED'])
const CENTER = new Set(['DFC', 'LIB', 'MCD', 'MC', 'MCO', 'MP', 'DC', 'SD'])

/** Banda de una demarcación (las de sala o el portero no tienen) */
function sideOf(label: string): Side | null {
  if (LEFT.has(label)) return 'L'
  if (RIGHT.has(label)) return 'R'
  if (CENTER.has(label)) return 'C'
  return null
}

/**
 * Demarcación de una ficha después de moverla. Si sigue en la misma línea y
 * banda conserva la suya (un MCO sigue siendo MCO aunque lo muevas un poco);
 * si cambia de línea o de banda, pasa a la de la zona nueva.
 */
export function labelAfterMove(label: string, x: number, y: number): string {
  const zone = zoneLabel(x, y)
  if (zone === label) return label
  if (groupForLabel(zone) !== groupForLabel(label)) return zone
  const from = sideOf(label)
  const to = sideOf(zone)
  return from && to && from !== to ? zone : label
}
