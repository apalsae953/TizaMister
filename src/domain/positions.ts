import type { PlayerStatus, PositionGroup } from './types'

export const POSITION_GROUPS: { id: PositionGroup; label: string; plural: string }[] = [
  { id: 'POR', label: 'Portero', plural: 'Porteros' },
  { id: 'DEF', label: 'Defensa', plural: 'Defensas' },
  { id: 'MED', label: 'Centrocampista', plural: 'Centrocampistas' },
  { id: 'DEL', label: 'Delantero', plural: 'Delanteros' },
]

// Demarcaciones habituales de cada grupo (para elegir rápido con un toque)
export const ROLES_BY_GROUP: Record<PositionGroup, string[]> = {
  POR: ['POR'],
  DEF: ['LI', 'DFC', 'LD', 'CAI', 'CAD', 'LIB', 'CIE'],
  MED: ['MCD', 'MC', 'MCO', 'MI', 'MD', 'MP', 'ALA'],
  DEL: ['EI', 'DC', 'ED', 'SD', 'PIV'],
}

export const ROLE_NAMES: Record<string, string> = {
  POR: 'Portero',
  LI: 'Lateral izquierdo',
  LD: 'Lateral derecho',
  DFC: 'Defensa central',
  CAI: 'Carrilero izquierdo',
  CAD: 'Carrilero derecho',
  LIB: 'Líbero',
  CIE: 'Cierre',
  MCD: 'Mediocentro defensivo',
  MC: 'Mediocentro',
  MCO: 'Mediapunta',
  MI: 'Interior / medio izquierdo',
  MD: 'Interior / medio derecho',
  MP: 'Mediapunta',
  ALA: 'Ala',
  EI: 'Extremo izquierdo',
  ED: 'Extremo derecho',
  DC: 'Delantero centro',
  SD: 'Segundo delantero',
  PIV: 'Pívot',
}

const GROUP_BY_ROLE: Record<string, PositionGroup> = Object.fromEntries(
  (Object.keys(ROLES_BY_GROUP) as PositionGroup[]).flatMap((group) =>
    ROLES_BY_GROUP[group].map((role) => [role, group] as const),
  ),
)

/** Grupo de posición al que pertenece una etiqueta de hueco ("LD" → DEF) */
export function groupForLabel(label: string): PositionGroup {
  return GROUP_BY_ROLE[label.trim().toUpperCase()] ?? 'MED'
}

export const STATUS_INFO: Record<PlayerStatus, { label: string; short: string; available: boolean }> = {
  ok: { label: 'Disponible', short: 'OK', available: true },
  doubt: { label: 'Duda', short: 'Duda', available: true },
  injured: { label: 'Lesionado', short: 'Les.', available: false },
  suspended: { label: 'Sancionado', short: 'Sanc.', available: false },
  unavailable: { label: 'No disponible', short: 'Baja', available: false },
}

export const STATUS_ORDER: PlayerStatus[] = ['ok', 'doubt', 'injured', 'suspended', 'unavailable']
