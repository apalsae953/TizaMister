import type { PitchView } from '../../domain/types'

// ---------------------------------------------------------------------------
// Geometría del campo en "unidades de campo" (68 × 105, como un campo real en
// metros) con un margen alrededor. La usan tanto el SVG de la pantalla como el
// <canvas> de la imagen exportada, para que se vean idénticos.
// La portería propia está ABAJO.
// ---------------------------------------------------------------------------

export const PITCH_W = 68
export const PITCH_H = 105
const M = 3 // margen
const FIELD = { x: M, y: M, w: PITCH_W - 2 * M, h: PITCH_H - 2 * M }
const S = FIELD.w / PITCH_W // escala de metros a unidades

/**
 * Zona visible de cada vista. "Medio campo" muestra nuestra mitad y un poco
 * del campo rival (con el círculo central entero): así es más alto y
 * aprovecha mejor la pantalla vertical del móvil.
 */
export const VIEWBOX: Record<PitchView, { x: number; y: number; w: number; h: number }> = {
  full: { x: 0, y: 0, w: PITCH_W, h: PITCH_H },
  half: { x: 0, y: 30, w: PITCH_W, h: PITCH_H - 30 },
}

export const aspectRatio = (view: PitchView) => VIEWBOX[view].w / VIEWBOX[view].h

export type Shape =
  | { t: 'rect'; x: number; y: number; w: number; h: number }
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { t: 'circle'; cx: number; cy: number; r: number }
  | { t: 'arc'; cx: number; cy: number; r: number; a0: number; a1: number }
  | { t: 'dot'; cx: number; cy: number; r: number }

/** Franjas del césped */
export function stripes(count = 12): { y: number; h: number }[] {
  const h = FIELD.h / count
  return Array.from({ length: count }, (_, i) => ({ y: FIELD.y + i * h, h }))
}

export const FIELD_RECT = FIELD

/** Todas las líneas de cal del campo */
export function pitchShapes(): Shape[] {
  const cx = PITCH_W / 2
  const top = FIELD.y
  const bottom = FIELD.y + FIELD.h
  const midY = FIELD.y + FIELD.h / 2
  const boxW = 40.32 * S
  const boxD = 16.5 * S
  const smallW = 18.32 * S
  const smallD = 5.5 * S
  const spot = 11 * S
  const r = 9.15 * S
  const goalW = 7.32 * S
  // Ángulo donde el arco del área corta la línea del área
  const cut = Math.asin((boxD - spot) / r)

  return [
    { t: 'rect', ...FIELD },
    { t: 'line', x1: FIELD.x, y1: midY, x2: FIELD.x + FIELD.w, y2: midY },
    { t: 'circle', cx, cy: midY, r },
    { t: 'dot', cx, cy: midY, r: 0.55 },
    // Área y portería de arriba (rival)
    { t: 'rect', x: cx - boxW / 2, y: top, w: boxW, h: boxD },
    { t: 'rect', x: cx - smallW / 2, y: top, w: smallW, h: smallD },
    { t: 'dot', cx, cy: top + spot, r: 0.45 },
    { t: 'arc', cx, cy: top + spot, r, a0: cut, a1: Math.PI - cut },
    { t: 'rect', x: cx - goalW / 2, y: top - 1.8, w: goalW, h: 1.8 },
    // Área y portería de abajo (propia)
    { t: 'rect', x: cx - boxW / 2, y: bottom - boxD, w: boxW, h: boxD },
    { t: 'rect', x: cx - smallW / 2, y: bottom - smallD, w: smallW, h: smallD },
    { t: 'dot', cx, cy: bottom - spot, r: 0.45 },
    { t: 'arc', cx, cy: bottom - spot, r, a0: Math.PI + cut, a1: 2 * Math.PI - cut },
    { t: 'rect', x: cx - goalW / 2, y: bottom, w: goalW, h: 1.8 },
    // Banderines de córner
    { t: 'arc', cx: FIELD.x, cy: top, r: 1, a0: 0, a1: Math.PI / 2 },
    { t: 'arc', cx: FIELD.x + FIELD.w, cy: top, r: 1, a0: Math.PI / 2, a1: Math.PI },
    { t: 'arc', cx: FIELD.x, cy: bottom, r: 1, a0: (3 * Math.PI) / 2, a1: 2 * Math.PI },
    { t: 'arc', cx: FIELD.x + FIELD.w, cy: bottom, r: 1, a0: Math.PI, a1: (3 * Math.PI) / 2 },
  ]
}

/** Arco en formato de ruta SVG (sentido horario en coordenadas de pantalla) */
export function arcPath(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const x0 = cx + r * Math.cos(a0)
  const y0 = cy + r * Math.sin(a0)
  const x1 = cx + r * Math.cos(a1)
  const y1 = cy + r * Math.sin(a1)
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`
}
