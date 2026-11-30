// Límites de tamaño. Deben coincidir con firestore.rules
export const LIMITS = {
  teamName: 60,
  playerName: 40,
  playerRole: 6,
  playerNotes: 300,
  lineupName: 80,
  lineupNotes: 1000,
  opponent: 60,
  systemName: 40,
  bench: 40,
  /** Fichas de cada equipo en el campo (fútbol 11) */
  onPitch: 11,
  maxNumber: 99,
} as const

export const TERMS_VERSION = '2026-11-30'
