import { onSnapshot, type DocumentReference, type DocumentSnapshot, type Query } from 'firebase/firestore'
import { useEffect, useState } from 'react'

export interface LiveList<T> {
  items: T[]
  loading: boolean
  error: Error | null
  /** true si los datos vienen solo de la caché local (pueden estar incompletos) */
  fromCache: boolean
}

/**
 * Escucha en tiempo real una colección. `key` identifica la consulta: cuando
 * cambia, se vuelve a suscribir. Con la caché local, los datos llegan al
 * instante aunque no haya conexión.
 */
export function useLiveList<T>(
  key: string | null,
  buildQuery: () => Query,
  map: (snap: DocumentSnapshot) => T,
): LiveList<T> {
  const [state, setState] = useState<LiveList<T> & { key: string | null }>({
    key: null,
    items: [],
    loading: true,
    error: null,
    fromCache: true,
  })

  useEffect(() => {
    if (!key) return
    const unsubscribe = onSnapshot(
      buildQuery(),
      { includeMetadataChanges: true },
      (snapshot) =>
        setState({
          key,
          items: snapshot.docs.map(map),
          loading: false,
          error: null,
          fromCache: snapshot.metadata.fromCache,
        }),
      (error) => setState({ key, items: [], loading: false, error, fromCache: false }),
    )
    return unsubscribe
    // buildQuery y map dependen solo de `key`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // Mientras llega la primera respuesta de una consulta nueva, "cargando"
  if (!key) return { items: [], loading: false, error: null, fromCache: false }
  if (state.key !== key) return { items: [], loading: true, error: null, fromCache: true }
  return state
}

export interface LiveDoc<T> {
  data: T | null
  loading: boolean
  missing: boolean
  error: Error | null
}

/** Escucha en tiempo real un documento */
export function useLiveDoc<T>(
  key: string | null,
  buildRef: () => DocumentReference,
  map: (snap: DocumentSnapshot) => T,
): LiveDoc<T> {
  const [state, setState] = useState<LiveDoc<T> & { key: string | null }>({
    key: null,
    data: null,
    loading: true,
    missing: false,
    error: null,
  })

  useEffect(() => {
    if (!key) return
    const unsubscribe = onSnapshot(
      buildRef(),
      (snap) =>
        setState({ key, data: snap.exists() ? map(snap) : null, loading: false, missing: !snap.exists(), error: null }),
      (error) => setState({ key, data: null, loading: false, missing: false, error }),
    )
    return unsubscribe
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!key) return { data: null, loading: false, missing: true, error: null }
  if (state.key !== key) return { data: null, loading: true, missing: false, error: null }
  return state
}
