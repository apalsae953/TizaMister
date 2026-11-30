import { registerSW } from 'virtual:pwa-register'

// Service worker de la PWA (instalable y sin conexión).
// Con "autoUpdate", cuando publicamos una versión nueva el service worker se
// actualiza y la página se recarga sola, así nadie se queda con la antigua.
// Los cambios sin guardar no se pierden: Firestore los guarda en el dispositivo.

const HOUR = 60 * 60 * 1000

export function setupPwa(): void {
  if (!('serviceWorker' in navigator)) return
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      // Si la app se queda abierta mucho tiempo, busca actualizaciones cada hora
      if (registration) setInterval(() => void registration.update(), HOUR)
    },
  })
}
