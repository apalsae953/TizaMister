import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  linkWithRedirect,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInAnonymously,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore'
import { deleteAccountData } from '../data/account'
import { auth, db, googleProvider } from '../lib/firebase'
import { STORAGE_KEYS, writeLocal } from '../lib/storage'

// Acciones de sesión: invitado, Google, email y contraseña, recuperación y
// borrado de cuenta

const POPUP_UNAVAILABLE = ['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment']

// ---------------------------------------------------------------------------
// Modo invitado
// Firebase crea una cuenta anónima: se usa la app entera sin registrarse y,
// cuando el entrenador quiera, se convierte en cuenta normal conservando todo.
// ---------------------------------------------------------------------------

/** Entrar sin cuenta */
export async function signInAsGuest(): Promise<void> {
  await signInAnonymously(auth)
}

/** Borra los datos y la cuenta anónima (un invitado no puede recuperarla después) */
async function discardGuest(user: User): Promise<void> {
  await deleteAccountData(user.uid).catch(() => undefined)
  await deleteUser(user).catch(() => undefined)
}

export type UpgradeResult = 'linked' | 'switched' | 'cancelled'

/**
 * Convierte al invitado en cuenta de Google conservando sus datos.
 * Si esa cuenta de Google ya existía en la app, pregunta (confirmSwitch) si
 * quiere entrar con ella; en ese caso lo hecho como invitado se borra.
 */
export async function upgradeGuestWithGoogle(confirmSwitch: () => Promise<boolean>): Promise<UpgradeResult> {
  const user = auth.currentUser
  if (!user) throw new Error('Sin sesión')
  try {
    await linkWithPopup(user, googleProvider)
    // Fuerza un token nuevo para que la app se entere del cambio
    await user.getIdToken(true)
    return 'linked'
  } catch (error) {
    if (error instanceof FirebaseError && POPUP_UNAVAILABLE.includes(error.code)) {
      await linkWithRedirect(user, googleProvider)
      return 'linked'
    }
    if (error instanceof FirebaseError && error.code === 'auth/credential-already-in-use') {
      const credential = GoogleAuthProvider.credentialFromError(error)
      if (!credential) throw error
      if (!(await confirmSwitch())) return 'cancelled'
      await discardGuest(user)
      await signInWithCredential(auth, credential)
      return 'switched'
    }
    throw error
  }
}

/** Convierte al invitado en cuenta con email y contraseña conservando sus datos */
export async function upgradeGuestWithEmail(email: string, password: string, name: string): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error('Sin sesión')
  await linkWithCredential(user, EmailAuthProvider.credential(email.trim(), password))
  if (name.trim()) await updateProfile(user, { displayName: name.trim().slice(0, 60) })
  await sendEmailVerification(user).catch(() => undefined)
  await user.getIdToken(true)
}

/** Salir del modo invitado: borra sus datos (nadie podría volver a entrar en ellos) */
export async function leaveGuest(): Promise<void> {
  const user = auth.currentUser
  if (user?.isAnonymous) await discardGuest(user)
  await signOutEverywhereLocal()
}

/** Entrar con Google: ventana emergente y, si el navegador la bloquea, redirección */
export async function signInWithGoogle(): Promise<void> {
  try {
    await signInWithPopup(auth, googleProvider)
  } catch (error) {
    if (error instanceof FirebaseError && POPUP_UNAVAILABLE.includes(error.code)) {
      await signInWithRedirect(auth, googleProvider)
      return
    }
    throw error
  }
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function registerWithEmail(email: string, password: string, name: string): Promise<void> {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password)
  if (name.trim()) await updateProfile(user, { displayName: name.trim().slice(0, 60) })
  // El correo de verificación ayuda a recuperar la cuenta si se olvida la contraseña
  await sendEmailVerification(user).catch(() => undefined)
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim())
}

/**
 * Cierra sesión y borra la copia local de los datos del dispositivo
 * (importante en móviles u ordenadores compartidos).
 */
export async function signOutEverywhereLocal(): Promise<void> {
  await signOut(auth)
  writeLocal(STORAGE_KEYS.lastTeam, null)
  writeLocal(STORAGE_KEYS.lastLineup, null)
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch {
    // Si no se puede limpiar la caché no bloqueamos el cierre de sesión
  }
  window.location.assign('/')
}

export function usesPassword(user: User): boolean {
  return user.providerData.some((p) => p.providerId === 'password')
}

/** Vuelve a confirmar la identidad (Firebase lo exige para borrar la cuenta) */
export async function reauthenticate(user: User, password?: string): Promise<void> {
  // Un invitado no tiene con qué volver a identificarse
  if (user.isAnonymous) return
  if (usesPassword(user)) {
    if (!password || !user.email) throw new Error('Falta la contraseña')
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password))
  } else {
    await reauthenticateWithPopup(user, googleProvider)
  }
}

/** Borra todos los datos y después la cuenta. No se puede deshacer. */
export async function deleteAccount(user: User, password?: string): Promise<void> {
  await reauthenticate(user, password)
  await deleteAccountData(user.uid)
  await deleteUser(user)
  writeLocal(STORAGE_KEYS.lastTeam, null)
  writeLocal(STORAGE_KEYS.lastLineup, null)
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch {
    // ignorado
  }
  window.location.assign('/')
}

/** Mensajes de error de inicio de sesión en español */
export function authErrorMessage(error: unknown): string {
  const code = error instanceof FirebaseError ? error.code : ''
  switch (code) {
    case 'auth/invalid-email':
      return 'Ese correo no parece válido.'
    case 'auth/missing-password':
      return 'Escribe tu contraseña.'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.'
    case 'auth/email-already-in-use':
      return 'Ya hay una cuenta con ese correo. Prueba a entrar.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'La contraseña es demasiado débil: usa al menos 8 caracteres.'
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera un momento y vuelve a probar.'
    case 'auth/network-request-failed':
      return 'Sin conexión. Comprueba tu internet.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return ''
    case 'auth/requires-recent-login':
      return 'Por seguridad, vuelve a iniciar sesión y repite la acción.'
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return 'Este método de acceso aún no está activado.'
    case 'auth/credential-already-in-use':
      return 'Esa cuenta ya está registrada en la app.'
    case 'auth/provider-already-linked':
      return 'Tu cuenta ya está guardada.'
    case 'auth/unauthorized-domain':
      return 'Este dominio no está autorizado para iniciar sesión.'
    default:
      return 'No se pudo completar. Inténtalo de nuevo.'
  }
}
