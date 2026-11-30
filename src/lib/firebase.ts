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
// La configuración web de Firebase NO es secreta: Google la diseña para ir en
// el código de la web (cualquiera puede verla en el navegador). Lo que protege
// los datos son las reglas de Firestore (firestore.rules), que solo dejan a
// cada usuario acceder a lo suyo, y los dominios autorizados de Authentication.
//
// Por eso va escrita aquí: la web funciona igual en Vercel, Firebase Hosting o
// cualquier otro sitio sin configurar nada. Si algún día se usa otro proyecto
// de Firebase, basta con poner las variables VITE_FIREBASE_* (ver .env.example).
// ---------------------------------------------------------------------------

/** Proyecto de Firebase de TizaMister ("tiza-alineaciones") */
const PUBLIC_CONFIG = {
  apiKey: 'AIzaSyDB1X1nO8ynMmfdoAynbZBnpBcuG96PD2I',
  authDomain: 'tiza-alineaciones.firebaseapp.com',
  projectId: 'tiza-alineaciones',
  appId: '1:525222154153:web:5b311a182c217db5723eb8',
  messagingSenderId: '525222154153',
}

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY || PUBLIC_CONFIG.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || PUBLIC_CONFIG.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || PUBLIC_CONFIG.projectId,
  appId: env.VITE_FIREBASE_APP_ID || PUBLIC_CONFIG.appId,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || PUBLIC_CONFIG.messagingSenderId,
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
