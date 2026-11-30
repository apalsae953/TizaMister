// Tipos del dominio: equipos, jugadores, sistemas y alineaciones.
// Las coordenadas de los huecos van de 0 a 100 en ambos ejes:
//   x: 0 = banda izquierda, 100 = banda derecha
//   y: 0 = zona de ataque (arriba), 100 = portería propia (abajo)

export type Modality = 'f11' | 'f8' | 'f7' | 'f5'

/** Grandes grupos de posición para ordenar la plantilla */
export type PositionGroup = 'POR' | 'DEF' | 'MED' | 'DEL'

export type PlayerStatus = 'ok' | 'doubt' | 'injured' | 'suspended' | 'unavailable'

/** Pie dominante: derecho, izquierdo o ambos */
export type Foot = 'R' | 'L' | 'B' | null

/** Campo completo o medio campo */
export type PitchView = 'full' | 'half'

export interface Team {
  id: string
  name: string
  modality: Modality
  shirtColor: string
  numberColor: string
  gkColor: string
  createdAt: Date | null
  updatedAt: Date | null
}

export interface Player {
  id: string
  name: string
  number: number | null
  position: PositionGroup
  /** Demarcación concreta opcional (LD, MC, DC...) */
  role: string
  status: PlayerStatus
  foot: Foot
  notes: string
  createdAt: Date | null
  updatedAt: Date | null
}

/** Posición de un sistema (sin jugador) */
export interface SystemSlot {
  x: number
  y: number
  label: string
}

/** Hueco de una alineación: posición + jugador asignado (o vacío) */
export interface Slot extends SystemSlot {
  id: string
  playerId: string | null
}

export interface SystemDef {
  id: string
  name: string
  modality: Modality
  slots: SystemSlot[]
  /** true si lo ha creado el entrenador */
  custom: boolean
  /** Grupo para agrupar en pantalla (p. ej. "Defensa de 4") */
  group: string
  /** Apodo popular del sistema (p. ej. "Rombo") */
  nick?: string
}

/** La parte "editable" de una alineación (lo que entra en deshacer/rehacer) */
export interface LineupState {
  slots: Slot[]
  bench: string[]
  captainId: string | null
}

/** Ficha del rival en la pizarra: solo posición y dorsal */
export interface Rival {
  id: string
  x: number
  y: number
  number: number | null
}

export interface Lineup extends LineupState {
  id: string
  name: string
  modality: Modality
  systemName: string
  view: PitchView
  /** Fichas del rival (pueden no estar) */
  rivals: Rival[]
  /** Color de las fichas del rival */
  rivalColor: string
  opponent: string
  /** Fecha del partido en formato AAAA-MM-DD o cadena vacía */
  matchDate: string
  notes: string
  favorite: boolean
  createdAt: Date | null
  updatedAt: Date | null
}
