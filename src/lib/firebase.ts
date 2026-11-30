import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

// ---------------------------------------------------------------------------
// Inicialización de Firebase.
// La configuración web de Firebase NO es secreta: lo que protege los datos son
// las reglas de Firestore (firestore.rules), que solo dejan a cada usuario
// acceder a lo suyo.
// ---------------------------------------------------------------------------

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
}

/** En desarrollo se puede trabajar contra los emuladores locales (sin tocar datos reales) */
export const usingEmulators = import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === 'true'

export const app = initializeApp(config)

export const auth = getAuth(app)
auth.languageCode = 'es'

// Caché persistente en el dispositivo: la app funciona sin cobertura y
// sincroniza los cambios al recuperarla. Con emuladores se usa memoria para
// no mezclar datos de prueba con los reales.
export const db = initializeFirestore(app, {
  localCache: usingEmulators
    ? memoryLocalCache()
    : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
})

if (usingEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
