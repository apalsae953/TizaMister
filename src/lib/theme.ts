import { readLocal, STORAGE_KEYS, writeLocal } from './storage'

export type ThemePref = 'system' | 'light' | 'dark'

// Color de la barra de estado del móvil para cada tema (igual que el fondo)
const THEME_COLORS = { dark: '#0f1412', light: '#f2f0e9' } as const

const media = () => window.matchMedia('(prefers-color-scheme: light)')

export function getThemePref(): ThemePref {
  const value = readLocal(STORAGE_KEYS.theme)
  return value === 'light' || value === 'dark' ? value : 'system'
}

export function resolveTheme(pref: ThemePref): 'light' | 'dark' {
  if (pref === 'system') return media().matches ? 'light' : 'dark'
  return pref
}

/** Aplica el tema al documento y a la barra de estado del navegador */
export function applyTheme(pref: ThemePref): void {
  const theme = resolveTheme(pref)
  document.documentElement.dataset.theme = theme
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.removeAttribute('media')
    meta.content = THEME_COLORS[theme]
  })
}

export function setThemePref(pref: ThemePref): void {
  writeLocal(STORAGE_KEYS.theme, pref === 'system' ? null : pref)
  applyTheme(pref)
}

/** Aplica el tema guardado y sigue los cambios del sistema si está en automático */
export function initTheme(): void {
  applyTheme(getThemePref())
  media().addEventListener('change', () => {
    if (getThemePref() === 'system') applyTheme('system')
  })
}
