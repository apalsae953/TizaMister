// Acceso seguro a localStorage: en modo privado o con el almacenamiento
// bloqueado puede lanzar errores, y la app debe seguir funcionando igual.
// Solo se usa para preferencias de este dispositivo (tema, último equipo y
// última pizarra abierta).

export function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeLocal(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    // Sin almacenamiento disponible: no pasa nada, solo no se recuerda
  }
}

export const STORAGE_KEYS = {
  theme: 'tiza.theme',
  lastTeam: 'tiza.lastTeam',
  lastLineup: 'tiza.lastLineup',
} as const
