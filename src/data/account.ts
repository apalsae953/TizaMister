import { deleteDoc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { TERMS_VERSION } from '../domain/limits'
import { db } from '../lib/firebase'
import { lineupsCol, playersCol, systemsCol, teamsCol, userRef } from './refs'

/** Crea el perfil mínimo del entrenador la primera vez que entra */
export async function ensureProfile(uid: string): Promise<void> {
  try {
    const snap = await getDoc(userRef(uid))
    if (snap.exists()) return
    await setDoc(userRef(uid), {
      termsVersion: TERMS_VERSION,
      termsAcceptedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  } catch {
    // Sin conexión: se intentará en el próximo inicio de sesión
  }
}

const plain = (data: Record<string, unknown>) =>
  JSON.parse(
    JSON.stringify(data, (_key, value) =>
      value && typeof value === 'object' && typeof value.toDate === 'function' ? value.toDate().toISOString() : value,
    ),
  )

/** Copia de todos tus datos en JSON (derecho de portabilidad del RGPD) */
export async function exportAccountData(uid: string, email: string | null) {
  const [profile, teams, systems] = await Promise.all([
    getDoc(userRef(uid)),
    getDocs(teamsCol(uid)),
    getDocs(systemsCol(uid)),
  ])
  const teamData = await Promise.all(
    teams.docs.map(async (team) => {
      const [players, lineups] = await Promise.all([getDocs(playersCol(uid, team.id)), getDocs(lineupsCol(uid, team.id))])
      return {
        id: team.id,
        ...plain(team.data()),
        players: players.docs.map((d) => ({ id: d.id, ...plain(d.data()) })),
        lineups: lineups.docs.map((d) => ({ id: d.id, ...plain(d.data()) })),
      }
    }),
  )
  return {
    exportedAt: new Date().toISOString(),
    account: { uid, email },
    profile: profile.exists() ? plain(profile.data()) : null,
    teams: teamData,
    systems: systems.docs.map((d) => ({ id: d.id, ...plain(d.data()) })),
  }
}

/** Borra TODOS los datos del entrenador en Firestore (antes de borrar la cuenta) */
export async function deleteAccountData(uid: string): Promise<void> {
  const teams = await getDocs(teamsCol(uid))
  const refs = [...(await getDocs(systemsCol(uid))).docs.map((d) => d.ref)]
  for (const team of teams.docs) {
    const [players, lineups] = await Promise.all([getDocs(playersCol(uid, team.id)), getDocs(lineupsCol(uid, team.id))])
    refs.push(...players.docs.map((d) => d.ref), ...lineups.docs.map((d) => d.ref), team.ref)
  }
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref))
    await batch.commit()
  }
  await deleteDoc(userRef(uid))
}
