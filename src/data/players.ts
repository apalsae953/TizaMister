import { deleteDoc, doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { LIMITS } from '../domain/limits'
import type { Player } from '../domain/types'
import { db } from '../lib/firebase'
import { track } from '../lib/errors'
import { toPlayer } from './convert'
import { playerRef, playersCol } from './refs'
import { useLiveList } from './useLive'

export type PlayerInput = Omit<Player, 'id' | 'createdAt' | 'updatedAt'>

const POSITION_ORDER = { POR: 0, DEF: 1, MED: 2, DEL: 3 } as const

/** Orden natural de la plantilla: por línea y luego por dorsal */
export function comparePlayers(a: Player, b: Player): number {
  const pos = POSITION_ORDER[a.position] - POSITION_ORDER[b.position]
  if (pos !== 0) return pos
  const num = (a.number ?? 1000) - (b.number ?? 1000)
  if (num !== 0) return num
  return a.name.localeCompare(b.name, 'es')
}

function clean(input: PlayerInput): PlayerInput {
  const number =
    input.number === null || !Number.isInteger(input.number) || input.number < 0 || input.number > LIMITS.maxNumber
      ? null
      : input.number
  return {
    // El nombre puede quedar vacío: en la pizarra basta con el dorsal
    name: input.name.trim().slice(0, LIMITS.playerName),
    number,
    position: input.position,
    role: input.role.trim().toUpperCase().slice(0, LIMITS.playerRole),
    status: input.status,
    foot: input.foot,
    notes: input.notes.trim().slice(0, LIMITS.playerNotes),
  }
}

export function usePlayers(uid: string, teamId: string) {
  const list = useLiveList(`players:${uid}:${teamId}`, () => playersCol(uid, teamId), toPlayer)
  return { ...list, items: [...list.items].sort(comparePlayers) }
}

export function createPlayer(uid: string, teamId: string, input: PlayerInput): string {
  const ref = doc(playersCol(uid, teamId))
  void track(setDoc(ref, { ...clean(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  return ref.id
}

/** Alta de muchos jugadores de golpe (pegar lista) */
export function createPlayers(uid: string, teamId: string, inputs: PlayerInput[]): void {
  for (let i = 0; i < inputs.length; i += 400) {
    const batch = writeBatch(db)
    for (const input of inputs.slice(i, i + 400)) {
      batch.set(doc(playersCol(uid, teamId)), {
        ...clean(input),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    }
    void track(batch.commit())
  }
}

export function updatePlayer(uid: string, teamId: string, playerId: string, input: PlayerInput): void {
  void track(updateDoc(playerRef(uid, teamId, playerId), { ...clean(input), updatedAt: serverTimestamp() }))
}

export function deletePlayer(uid: string, teamId: string, playerId: string): void {
  void track(deleteDoc(playerRef(uid, teamId, playerId)), 'No se pudo borrar')
}
