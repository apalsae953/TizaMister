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

/** Demarcación aproximada según la zona donde se suelta una ficha */
export function zoneLabel(x: number, y: number): string {
  if (inKeeperZone(x, y)) return 'POR'
  if (y >= 62) return 'DFC'
  if (y >= 36) return 'MC'
  return 'DC'
}
