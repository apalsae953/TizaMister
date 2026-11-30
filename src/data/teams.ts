import { deleteDoc, doc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { LIMITS } from '../domain/limits'
import type { Modality, Team } from '../domain/types'
import { db } from '../lib/firebase'
import { track } from '../lib/errors'
import { toTeam } from './convert'
import { lineupsCol, playersCol, teamRef, teamsCol } from './refs'
import { useLiveDoc, useLiveList } from './useLive'

export interface TeamInput {
  name: string
  modality: Modality
  shirtColor: string
  numberColor: string
  gkColor: string
}

const clean = (input: TeamInput): TeamInput => ({
  ...input,
  name: input.name.trim().slice(0, LIMITS.teamName) || 'Mi equipo',
})

export function useTeams(uid: string | null) {
  const list = useLiveList(uid ? `teams:${uid}` : null, () => teamsCol(uid!), toTeam)
  const items = [...list.items].sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0))
  return { ...list, items }
}

export function useTeam(uid: string, teamId: string) {
  return useLiveDoc(`team:${uid}:${teamId}`, () => teamRef(uid, teamId), toTeam)
}

/** Crea un equipo y devuelve su id al instante (funciona sin conexión) */
export function createTeam(uid: string, input: TeamInput): string {
  const ref = doc(teamsCol(uid))
  void track(setDoc(ref, { ...clean(input), createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  return ref.id
}

export function updateTeam(uid: string, teamId: string, input: TeamInput): void {
  void track(updateDoc(teamRef(uid, teamId), { ...clean(input), updatedAt: serverTimestamp() }))
}

/** Borra un equipo con todos sus jugadores y alineaciones */
export async function deleteTeam(uid: string, team: Team): Promise<void> {
  const [players, lineups] = await Promise.all([getDocs(playersCol(uid, team.id)), getDocs(lineupsCol(uid, team.id))])
  const refs = [...players.docs, ...lineups.docs].map((d) => d.ref)
  // Firestore admite hasta 500 operaciones por lote
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref))
    await batch.commit()
  }
  await deleteDoc(teamRef(uid, team.id))
}
