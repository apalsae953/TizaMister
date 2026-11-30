import { getRedirectResult, onIdTokenChanged, type User } from 'firebase/auth'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ensureProfile } from '../data/account'
import { auth } from '../lib/firebase'
import { reportError } from '../lib/errors'

type AuthState =
  | { status: 'loading'; user: null }
  | { status: 'signedOut'; user: null }
  /** rev cambia cuando cambia algo de la cuenta (p. ej. el invitado crea su cuenta) */
  | { status: 'signedIn'; user: User; rev: number }

const AuthContext = createContext<AuthState>({ status: 'loading', user: null })

/** Mantiene la sesión: Firebase la recuerda en el dispositivo entre visitas */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null })

  useEffect(() => {
    // Si se entró con redirección (móviles sin ventanas emergentes), recoge el resultado
    getRedirectResult(auth).catch((error) => reportError(error, 'No se pudo iniciar sesión'))
    let lastUid: string | null = null
    // onIdTokenChanged también avisa cuando un invitado pasa a tener cuenta
    return onIdTokenChanged(auth, (user) => {
      if (user) {
        setState((s) => ({ status: 'signedIn', user, rev: (s.status === 'signedIn' ? s.rev : 0) + 1 }))
        if (user.uid !== lastUid) {
          lastUid = user.uid
          void ensureProfile(user.uid)
        }
      } else {
        lastUid = null
        setState({ status: 'signedOut', user: null })
      }
    })
  }, [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  return useContext(AuthContext)
}

/** Usuario con sesión iniciada (solo dentro de pantallas protegidas) */
export function useUser(): User {
  const state = useContext(AuthContext)
  if (state.status !== 'signedIn') throw new Error('Se necesita una sesión iniciada')
  return state.user
}
