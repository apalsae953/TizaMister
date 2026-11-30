import { LIMITS } from './limits'
import type { PositionGroup } from './types'

export interface ParsedPlayer {
  name: string
  number: number | null
  position: PositionGroup | null
}

// Palabras completas (sin distinguir mayúsculas) que indican la posición
const WORDS: [RegExp, PositionGroup][] = [
  [/\b(portero|guardameta|arquero)\b/i, 'POR'],
  [/\b(defensa|lateral|central|carrilero|cierre)\b/i, 'DEF'],
  [/\b(centrocampista|mediocentro|medio|interior|pivote|mediapunta|volante)\b/i, 'MED'],
  [/\b(delantero|extremo|punta|ariete)\b/i, 'DEL'],
]

// Abreviaturas: solo en MAYÚSCULAS para no confundir "Del Bosque" con "DEL"
const CODES: [RegExp, PositionGroup][] = [
  [/\b(POR|PT|GK)\b/, 'POR'],
  [/\b(DEF|DFC|LD|LI|CAD|CAI)\b/, 'DEF'],
  [/\b(MED|MC|MCD|MCO|MI|MD|MP)\b/, 'MED'],
  [/\b(DEL|DC|EI|ED|SD)\b/, 'DEL'],
]

/**
 * Convierte una lista pegada (una línea por jugador) en jugadores.
 * Acepta "7 Pedro", "7. Pedro", "Pedro 7", "Pedro (7)", "#7 Pedro"
 * y, opcionalmente, la posición escrita en la línea.
 */
export function parseSquadList(text: string): ParsedPlayer[] {
  const players: ParsedPlayer[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.replace(/^[\s\-*•·–]+/, '').trim()
    if (!line) continue

    let position: PositionGroup | null = null
    for (const [regex, group] of [...WORDS, ...CODES]) {
      if (regex.test(line)) {
        position = group
        line = line.replace(regex, ' ')
        break
      }
    }

    let number: number | null = null
    const leading = line.match(/^#?(\d{1,2})\s*[.\-)–:]?\s+(.*)$/)
    const trailing = line.match(/^(.*?)[\s(#-]+(\d{1,2})\)?\s*$/)
    if (leading) {
      number = Number(leading[1])
      line = leading[2]
    } else if (trailing) {
      number = Number(trailing[2])
      line = trailing[1]
    }

    // Limpia restos: paréntesis vacíos, guiones y espacios sobrantes
    const name = line
      .replace(/\(\s*\)/g, ' ')
      .replace(/[\s\-–,;:()]+$/g, '')
      .replace(/^[\s\-–,;:()]+/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, LIMITS.playerName)
    if (!name) continue
    players.push({ name, number: number !== null && number <= LIMITS.maxNumber ? number : null, position })
  }
  return players
}
