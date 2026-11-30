import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { DEFAULT_RIVAL_COLOR } from '../domain/board'
import { LIMITS } from '../domain/limits'
import type { Lineup, Modality } from '../domain/types'
import { track } from '../lib/errors'
import { rivalsForSave, slotsForSave, toLineup } from './convert'
import { lineupRef, lineupsCol } from './refs'
import { useLiveDoc, useLiveList } from './useLive'

export type LineupInput = Omit<Lineup, 'id' | 'createdAt' | 'updatedAt'>

/** Prepara los campos para guardar respetando los límites de las reglas */
function forSave(input: Partial<LineupInput>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...input }
  if (input.name !== undefined) out.name = input.name.trim().slice(0, LIMITS.lineupName) || 'Alineación'
  if (input.notes !== undefined) out.notes = input.notes.slice(0, LIMITS.lineupNotes)
  if (input.opponent !== undefined) out.opponent = input.opponent.trim().slice(0, LIMITS.opponent)
  if (input.systemName !== undefined) out.systemName = input.systemName.slice(0, LIMITS.systemName)
  if (input.slots !== undefined) out.slots = slotsForSave(input.slots).slice(0, LIMITS.onPitch)
  if (input.rivals !== undefined) out.rivals = rivalsForSave(input.rivals).slice(0, LIMITS.onPitch)
  if (input.bench !== undefined) out.bench = input.bench.slice(0, LIMITS.bench)
  return out
}

/** Pizarra vacía: lo primero que ve quien entra por primera vez */
export function emptyLineupInput(modality: Modality, name: string): LineupInput {
  return {
    name,
    modality,
    systemName: '',
    view: 'full',
    slots: [],
    bench: [],
    captainId: null,
    rivals: [],
    rivalColor: DEFAULT_RIVAL_COLOR,
    opponent: '',
    matchDate: '',
    notes: '',
    favorite: false,
  }
}

export function useLineups(uid: string, teamId: string) {
  const list = useLiveList(`lineups:${uid}:${teamId}`, () => lineupsCol(uid, teamId), toLineup)
  // Favoritas primero y luego las más recientes
  const items = [...list.items].sort((a, b) => {
    if (a.favorite !== b.favorite) return a.favorite ? -1 : 1
    return (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0)
  })
  return { ...list, items }
}

export function useLineup(uid: string, teamId: string, lineupId: string) {
  return useLiveDoc(`lineup:${uid}:${teamId}:${lineupId}`, () => lineupRef(uid, teamId, lineupId), toLineup)
}

export function createLineup(uid: string, teamId: string, input: LineupInput): string {
  const ref = doc(lineupsCol(uid, teamId))
  void track(setDoc(ref, { ...forSave(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  return ref.id
}

/** Guarda cambios. Devuelve la promesa para poder mostrar "Guardado" */
export function updateLineup(uid: string, teamId: string, lineupId: string, patch: Partial<LineupInput>) {
  return track(updateDoc(lineupRef(uid, teamId, lineupId), { ...forSave(patch), updatedAt: serverTimestamp() }))
}

export function duplicateLineup(uid: string, teamId: string, lineup: Lineup): string {
  const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = lineup
  const copyName = `${lineup.name} (copia)`.slice(0, LIMITS.lineupName)
  return createLineup(uid, teamId, { ...rest, name: copyName, favorite: false })
}

export function deleteLineup(uid: string, teamId: string, lineupId: string): void {
  void track(deleteDoc(lineupRef(uid, teamId, lineupId)), 'No se pudo borrar')
}
