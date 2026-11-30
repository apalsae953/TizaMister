import { FirebaseError } from 'firebase/app'

// Canal sencillo para avisar de errores en segundo plano (p. ej. un guardado
// que falla) y mostrarlos como aviso en pantalla.

type Listener = (message: string) => void
const listeners = new Set<Listener>()

export function onAppError(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Traduce los errores habituales de Firebase a algo comprensible */
export function friendlyError(error: unknown): string {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'permission-denied':
        return 'No tienes permiso para hacer esto. Vuelve a iniciar sesión.'
      case 'unavailable':
        return 'Sin conexión con el servidor. Se reintentará automáticamente.'
      case 'resource-exhausted':
        return 'Se ha alcanzado el límite de uso por hoy. Inténtalo más tarde.'
      default:
        return `Algo ha fallado (${error.code}).`
    }
  }
  return 'Algo ha fallado. Inténtalo de nuevo.'
}

export function reportError(error: unknown, context?: string): void {
  console.error(context ?? 'Error', error)
  const message = context ? `${context}: ${friendlyError(error)}` : friendlyError(error)
  listeners.forEach((listener) => listener(message))
}

/**
 * Lanza una escritura sin bloquear la interfaz. Sin conexión, Firestore la
 * guarda en el dispositivo y la sube al volver la cobertura; si el servidor la
 * rechaza, se avisa.
 */
export function track<T>(promise: Promise<T>, context = 'No se pudo guardar'): Promise<T | undefined> {
  return promise.catch((error) => {
    reportError(error, context)
    return undefined
  })
}
