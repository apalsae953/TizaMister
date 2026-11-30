import type { Modality } from './types'

export interface ModalityInfo {
  id: Modality
  label: string
  short: string
  /** Jugadores en el campo, portero incluido */
  players: number
}

// Fútbol 11 es la modalidad principal; el resto se puede elegir por equipo
export const MODALITIES: Record<Modality, ModalityInfo> = {
  f11: { id: 'f11', label: 'Fútbol 11', short: 'F11', players: 11 },
  f8: { id: 'f8', label: 'Fútbol 8', short: 'F8', players: 8 },
  f7: { id: 'f7', label: 'Fútbol 7', short: 'F7', players: 7 },
  f5: { id: 'f5', label: 'Fútbol sala', short: 'Sala', players: 5 },
}

export const MODALITY_ORDER: Modality[] = ['f11', 'f8', 'f7', 'f5']

export function isModality(value: unknown): value is Modality {
  return typeof value === 'string' && value in MODALITIES
}
