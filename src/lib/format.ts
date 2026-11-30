// Utilidades de formato de texto y fechas (en español)

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' })
const shortDate = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' })
const matchDateFmt = new Intl.DateTimeFormat('es', { weekday: 'short', day: 'numeric', month: 'short' })

/** "hace 5 min", "ayer", "12 dic"... */
export function relativeTime(date: Date | null, now = new Date()): string {
  if (!date) return 'ahora'
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(seconds)
  if (abs < 45) return 'ahora mismo'
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour')
  if (abs < 86400 * 6) return rtf.format(Math.round(seconds / 86400), 'day')
  return shortDate.format(date)
}

/** "2026-12-12" → "sáb, 12 dic" */
export function formatMatchDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''
  const [y, m, d] = value.split('-').map(Number)
  return matchDateFmt.format(new Date(y, m - 1, d))
}

/** Nombre corto para la ficha del campo: "Pedro García López" → "P. López" si no cabe */
export function shortName(name: string, max = 12): string {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (clean.length <= max) return clean
  const parts = clean.split(' ')
  if (parts.length > 1) {
    const candidate = `${parts[0][0]}. ${parts[parts.length - 1]}`
    if (candidate.length <= max + 2) return candidate
    return parts[parts.length - 1].slice(0, max)
  }
  return clean.slice(0, max)
}

/** Nombre para mostrar en listas: si no tiene, "Jugador 7" */
export function playerLabel(player: { name: string; number: number | null }): string {
  const name = player.name.trim()
  if (name) return name
  return player.number != null ? `Jugador ${player.number}` : 'Jugador'
}

/** Texto del dorsal → número (null si está vacío o no está entre 0 y 99) */
export function parseNumber(text: string): number | null {
  if (text.trim() === '') return null
  const n = Number.parseInt(text, 10)
  return Number.isInteger(n) && n >= 0 && n <= 99 ? n : null
}

/** Iniciales para cuando el jugador no tiene dorsal */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/** Plural sencillo: plural(3, 'jugador', 'jugadores') → "3 jugadores" */
export function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`
}

/** Para nombres de archivo: "Jornada 12 vs Rayo" → "jornada-12-vs-rayo" */
export function slugify(text: string): string {
  return (
    text
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'alineacion'
  )
}
