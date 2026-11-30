import { collection, doc } from 'firebase/firestore'
import { db } from '../lib/firebase'

// Rutas de Firestore. Todo cuelga de /users/{uid}: así las reglas de
// seguridad garantizan que cada entrenador solo ve lo suyo.

export const userRef = (uid: string) => doc(db, 'users', uid)
export const teamsCol = (uid: string) => collection(db, 'users', uid, 'teams')
export const teamRef = (uid: string, teamId: string) => doc(db, 'users', uid, 'teams', teamId)
export const playersCol = (uid: string, teamId: string) => collection(db, 'users', uid, 'teams', teamId, 'players')
export const playerRef = (uid: string, teamId: string, playerId: string) =>
  doc(db, 'users', uid, 'teams', teamId, 'players', playerId)
export const lineupsCol = (uid: string, teamId: string) => collection(db, 'users', uid, 'teams', teamId, 'lineups')
export const lineupRef = (uid: string, teamId: string, lineupId: string) =>
  doc(db, 'users', uid, 'teams', teamId, 'lineups', lineupId)
export const systemsCol = (uid: string) => collection(db, 'users', uid, 'systems')
export const systemRef = (uid: string, systemId: string) => doc(db, 'users', uid, 'systems', systemId)
