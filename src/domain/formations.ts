import { MODALITIES } from './modalities'
import type { Modality, SystemDef, SystemSlot } from './types'

// ---------------------------------------------------------------------------
// Generador de sistemas a partir de su código ("4-2-3-1") y biblioteca de
// sistemas predefinidos por modalidad.
// ---------------------------------------------------------------------------

/** Altura del portero y de la línea más retrasada / más adelantada */
const GK_Y = 90
const BACK_Y = 72
const FRONT_Y = 18

/** Reparto horizontal según cuántos jugadores tenga la línea */
const LINE_X: Record<number, number[]> = {
  1: [50],
  2: [34, 66],
  3: [24, 50, 76],
  4: [12, 37, 63, 88],
  5: [8, 29, 50, 71, 92],
  6: [8, 25, 42, 58, 75, 92],
}

/** La línea de ataque se abre algo más para que los extremos vayan pegados a la banda */
const ATTACK_X: Record<number, number[]> = {
  1: [50],
  2: [36, 64],
  3: [20, 50, 80],
  4: [14, 38, 62, 86],
}

/** Pequeños ajustes de altura por demarcación (negativo = más adelantado) */
const Y_OFFSET: Record<string, number> = {
  LI: -3,
  LD: -3,
  CAI: -8,
  CAD: -8,
  MCD: 4,
  MCO: -4,
  MP: -2,
  EI: 4,
  ED: 4,
}

function defenseLabels(n: number, smallFormat: boolean): string[] {
  switch (n) {
    case 1:
      return ['DFC']
    case 2:
      return ['DFC', 'DFC']
    case 3:
      return smallFormat ? ['LI', 'DFC', 'LD'] : ['DFC', 'DFC', 'DFC']
    case 4:
      return ['LI', 'DFC', 'DFC', 'LD']
    case 5:
      return ['CAI', 'DFC', 'DFC', 'DFC', 'CAD']
    default:
      return Array(n).fill('DFC')
  }
}

function attackLabels(n: number): string[] {
  switch (n) {
    case 1:
      return ['DC']
    case 2:
      return ['DC', 'DC']
    case 3:
      return ['EI', 'DC', 'ED']
    case 4:
      return ['EI', 'DC', 'DC', 'ED']
    default:
      return Array(n).fill('DC')
  }
}

/** Línea ancha de medio campo: con defensa de 3 los de banda son carrileros */
function wideMidfield(n: number, wingBacks: boolean): string[] | null {
  if (n === 4) return wingBacks ? ['CAI', 'MC', 'MC', 'CAD'] : ['MI', 'MC', 'MC', 'MD']
  if (n === 5) return wingBacks ? ['CAI', 'MC', 'MCD', 'MC', 'CAD'] : ['MI', 'MC', 'MCD', 'MC', 'MD']
  if (n === 6) return ['MI', 'MC', 'MCD', 'MCD', 'MC', 'MD']
  return null
}

/**
 * Etiquetas de una línea de medio campo.
 * @param index posición de esta línea entre las de medio campo (0 = la más retrasada)
 * @param total número de líneas de medio campo
 */
function midfieldLabels(n: number, index: number, total: number, defenders: number): string[] {
  const wide = wideMidfield(n, defenders === 3)
  if (wide) return wide
  const isDeepest = index === 0
  const isMostAdvanced = index === total - 1
  if (total === 1) {
    return n === 1 ? ['MC'] : n === 2 ? ['MC', 'MC'] : ['MC', 'MCD', 'MC']
  }
  if (isDeepest) {
    return n === 1 ? ['MCD'] : n === 2 ? ['MCD', 'MCD'] : ['MC', 'MCD', 'MC']
  }
  if (isMostAdvanced) {
    return n === 1 ? ['MCO'] : n === 2 ? ['MP', 'MP'] : ['MI', 'MCO', 'MD']
  }
  return n === 1 ? ['MC'] : n === 2 ? ['MC', 'MC'] : ['MI', 'MC', 'MD']
}

function defaultLabels(modality: Modality, counts: number[]): string[][] {
  const smallFormat = modality !== 'f11'
  const lines = counts.length
  return counts.map((n, i) => {
    if (lines === 1) return Array(n).fill('MC')
    if (i === 0) return defenseLabels(n, smallFormat)
    if (i === lines - 1) return attackLabels(n)
    return midfieldLabels(n, i - 1, lines - 2, counts[0])
  })
}

const round = (v: number) => Math.round(v * 10) / 10

/** Convierte "4-2-3-1" en [4, 2, 3, 1] */
export function parseCode(code: string): number[] {
  return code.split('-').map((part) => Number.parseInt(part, 10))
}

/**
 * Genera las posiciones de un sistema. El portero siempre es el primer hueco.
 * @param labels etiquetas por línea (opcional); si no, se deducen del código
 */
export function buildFormation(modality: Modality, code: string, labels?: string[][]): SystemSlot[] {
  // Las líneas con 0 jugadores (p. ej. el "4-0" de sala) no se dibujan
  const counts = parseCode(code).filter((n) => n !== 0)
  const outfield = MODALITIES[modality].players - 1
  const total = counts.reduce((sum, n) => sum + n, 0)
  if (counts.some((n) => !Number.isFinite(n) || n < 1) || total !== outfield) {
    throw new Error(`El sistema ${code} no encaja en ${MODALITIES[modality].label}`)
  }
  const lineLabels = labels ?? defaultLabels(modality, counts)
  const slots: SystemSlot[] = [{ x: 50, y: GK_Y, label: 'POR' }]
  const lines = counts.length
  counts.forEach((n, i) => {
    const lineY = lines === 1 ? 45 : BACK_Y - (i * (BACK_Y - FRONT_Y)) / (lines - 1)
    const isAttack = lines > 1 && i === lines - 1
    const xs = (isAttack ? ATTACK_X[n] : LINE_X[n]) ?? LINE_X[Math.min(n, 6)]
    for (let j = 0; j < n; j++) {
      const label = lineLabels[i]?.[j] ?? 'MC'
      slots.push({ x: round(xs[j] ?? 50), y: round(lineY + (Y_OFFSET[label] ?? 0)), label })
    }
  })
  return slots
}

// ---------------------------------------------------------------------------
// Biblioteca de sistemas predefinidos
// ---------------------------------------------------------------------------

interface PresetSpec {
  code: string
  group: string
  nick?: string
  labels?: string[][]
}

const DEF3 = ['DFC', 'DFC', 'DFC']

const F11: PresetSpec[] = [
  { code: '4-4-2', group: 'Defensa de 4' },
  { code: '4-3-3', group: 'Defensa de 4' },
  { code: '4-2-3-1', group: 'Defensa de 4' },
  { code: '4-1-4-1', group: 'Defensa de 4' },
  {
    code: '4-4-1-1',
    group: 'Defensa de 4',
    labels: [['LI', 'DFC', 'DFC', 'LD'], ['MI', 'MC', 'MC', 'MD'], ['SD'], ['DC']],
  },
  { code: '4-1-2-1-2', group: 'Defensa de 4', nick: 'Rombo' },
  { code: '4-3-1-2', group: 'Defensa de 4' },
  { code: '4-3-2-1', group: 'Defensa de 4', nick: 'Árbol de Navidad' },
  { code: '4-2-2-2', group: 'Defensa de 4', nick: 'Cuadrado mágico' },
  { code: '4-5-1', group: 'Defensa de 4' },
  { code: '4-2-4', group: 'Defensa de 4' },
  { code: '4-1-3-2', group: 'Defensa de 4' },
  { code: '4-2-1-3', group: 'Defensa de 4' },
  { code: '4-1-2-3', group: 'Defensa de 4', nick: 'Pivote fijo' },
  { code: '3-5-2', group: 'Defensa de 3' },
  { code: '3-4-3', group: 'Defensa de 3' },
  { code: '3-4-1-2', group: 'Defensa de 3' },
  { code: '3-4-2-1', group: 'Defensa de 3' },
  {
    code: '3-1-4-2',
    group: 'Defensa de 3',
    labels: [DEF3, ['MCD'], ['CAI', 'MC', 'MC', 'CAD'], ['DC', 'DC']],
  },
  {
    code: '3-5-1-1',
    group: 'Defensa de 3',
    labels: [DEF3, ['CAI', 'MC', 'MCD', 'MC', 'CAD'], ['SD'], ['DC']],
  },
  {
    code: '3-3-3-1',
    group: 'Defensa de 3',
    labels: [DEF3, ['CAI', 'MCD', 'CAD'], ['EI', 'MCO', 'ED'], ['DC']],
  },
  {
    code: '3-2-4-1',
    group: 'Defensa de 3',
    labels: [DEF3, ['MCD', 'MCD'], ['CAI', 'MP', 'MP', 'CAD'], ['DC']],
  },
  { code: '3-1-2-1-3', group: 'Defensa de 3', nick: 'Rombo ofensivo' },
  { code: '5-3-2', group: 'Defensa de 5' },
  { code: '5-4-1', group: 'Defensa de 5' },
  { code: '5-2-3', group: 'Defensa de 5' },
  { code: '5-2-1-2', group: 'Defensa de 5' },
  {
    code: '5-3-1-1',
    group: 'Defensa de 5',
    labels: [['CAI', 'DFC', 'DFC', 'DFC', 'CAD'], ['MC', 'MCD', 'MC'], ['SD'], ['DC']],
  },
]

const F8: PresetSpec[] = [
  { code: '3-3-1', group: 'Habituales' },
  { code: '3-2-2', group: 'Habituales' },
  { code: '2-3-2', group: 'Habituales' },
  { code: '3-1-3', group: 'Habituales' },
  { code: '2-4-1', group: 'Habituales' },
  { code: '4-2-1', group: 'Defensivos' },
  { code: '3-2-1-1', group: 'Con mediapunta' },
  { code: '2-3-1-1', group: 'Con mediapunta' },
  { code: '2-1-3-1', group: 'Con mediapunta' },
  { code: '2-2-3', group: 'Ofensivos' },
]

const F7: PresetSpec[] = [
  { code: '3-2-1', group: 'Habituales' },
  { code: '2-3-1', group: 'Habituales' },
  { code: '3-1-2', group: 'Habituales' },
  { code: '2-1-2-1', group: 'Habituales', nick: 'Rombo' },
  { code: '1-3-2', group: 'Ofensivos' },
  { code: '2-2-2', group: 'Ofensivos' },
  { code: '2-1-3', group: 'Ofensivos' },
  { code: '1-2-2-1', group: 'Ofensivos' },
]

const F5: PresetSpec[] = [
  { code: '1-2-1', group: 'Habituales', nick: 'Rombo', labels: [['CIE'], ['ALA', 'ALA'], ['PIV']] },
  { code: '2-2', group: 'Habituales', nick: 'Cuadrado', labels: [['CIE', 'CIE'], ['ALA', 'ALA']] },
  { code: '3-1', group: 'Habituales', labels: [['ALA', 'CIE', 'ALA'], ['PIV']] },
  { code: '1-1-2', group: 'Otros', nick: 'Y', labels: [['CIE'], ['ALA'], ['PIV', 'PIV']] },
  { code: '2-1-1', group: 'Otros', labels: [['CIE', 'CIE'], ['ALA'], ['PIV']] },
  { code: '1-3', group: 'Otros', labels: [['CIE'], ['ALA', 'PIV', 'ALA']] },
  { code: '4-0', group: 'Otros', nick: 'En línea', labels: [['ALA', 'CIE', 'CIE', 'ALA']] },
]

const SPECS: Record<Modality, PresetSpec[]> = { f11: F11, f8: F8, f7: F7, f5: F5 }

const PRESETS: Record<Modality, SystemDef[]> = Object.fromEntries(
  (Object.keys(SPECS) as Modality[]).map((modality) => [
    modality,
    SPECS[modality].map(
      (spec): SystemDef => ({
        id: `${modality}-${spec.code}`,
        name: spec.code,
        nick: spec.nick,
        modality,
        group: spec.group,
        custom: false,
        slots: buildFormation(modality, spec.code, spec.labels),
      }),
    ),
  ]),
) as Record<Modality, SystemDef[]>

/** Sistemas predefinidos de una modalidad */
export function presetsFor(modality: Modality): SystemDef[] {
  return PRESETS[modality]
}

/** Sistema por defecto al crear una alineación */
export function defaultPreset(modality: Modality): SystemDef {
  const preferred: Record<Modality, string> = { f11: '4-3-3', f8: '3-3-1', f7: '3-2-1', f5: '1-2-1' }
  return findPreset(modality, preferred[modality]) ?? PRESETS[modality][0]
}

export function findPreset(modality: Modality, name: string): SystemDef | undefined {
  return PRESETS[modality].find((p) => p.name === name)
}

/** Agrupa una lista de sistemas por su grupo, respetando el orden de aparición */
export function groupSystems(systems: SystemDef[]): { group: string; items: SystemDef[] }[] {
  const groups: { group: string; items: SystemDef[] }[] = []
  for (const system of systems) {
    const existing = groups.find((g) => g.group === system.group)
    if (existing) existing.items.push(system)
    else groups.push({ group: system.group, items: [system] })
  }
  return groups
}
