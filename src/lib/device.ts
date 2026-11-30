import { useSyncExternalStore } from 'react'

/** Pequeña vibración de confirmación (solo Android; en iOS no hace nada) */
export function haptic(ms = 8): void {
  try {
    navigator.vibrate?.(ms)
  } catch {
    // Algunos navegadores lanzan error si no hay interacción previa
  }
}

/** Descarga un archivo generado en el navegador */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback)
  window.addEventListener('offline', callback)
  return () => {
    window.removeEventListener('online', callback)
    window.removeEventListener('offline', callback)
  }
}

/** ¿Hay conexión? Se actualiza solo al perderla o recuperarla */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true)
}

function subscribeMedia(query: string) {
  return (callback: () => void) => {
    const list = window.matchMedia(query)
    list.addEventListener('change', callback)
    return () => list.removeEventListener('change', callback)
  }
}

/** Escucha una media query (p. ej. para saber si la pantalla es ancha) */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => false,
  )
}
