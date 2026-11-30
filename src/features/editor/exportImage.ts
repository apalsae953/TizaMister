import { APP_NAME } from '../../config/app'
import { MODALITIES } from '../../domain/modalities'
import type { Lineup, LineupState, Player, Team } from '../../domain/types'
import { inkFor } from '../../lib/color'
import { formatMatchDate, initials, playerLabel, shortName } from '../../lib/format'
import { FIELD_RECT, pitchShapes, stripes, VIEWBOX } from '../pitch/geometry'

// ---------------------------------------------------------------------------
// Genera la imagen de la alineación (1080 × 1350, formato vertical que se ve
// bien en WhatsApp e Instagram) dibujando a mano en <canvas>.
// ---------------------------------------------------------------------------

const W = 1080
const H = 1350
const BG = '#0f1412'
const CHALK = '#d4f65a'
const TEXT = '#edf2ee'
const MUTED = '#8e9b94'
const DISPLAY = '"Barlow Condensed", "Arial Narrow", sans-serif'
const BODY = 'Barlow, Arial, sans-serif'

interface ExportInput {
  team: Team
  lineup: Pick<Lineup, 'name' | 'systemName' | 'opponent' | 'matchDate' | 'view' | 'modality' | 'rivals' | 'rivalColor'>
  state: LineupState
  players: Map<string, Player>
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Recorta un texto con "…" para que quepa en un ancho */
function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1)
  return `${out}…`
}

/** Dibuja el campo (mismas líneas que en pantalla) dentro del rectángulo dado */
function drawPitch(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, view: 'full' | 'half') {
  const vb = VIEWBOX[view]
  const scale = w / vb.w
  const px = (u: number) => x + (u - vb.x) * scale
  const py = (v: number) => y + (v - vb.y) * scale

  ctx.save()
  roundRect(ctx, x, y, w, h, 18)
  ctx.clip()
  ctx.fillStyle = '#285f3d'
  ctx.fillRect(x, y, w, h)
  stripes().forEach((s, i) => {
    ctx.fillStyle = i % 2 ? '#2d6b45' : '#317349'
    ctx.fillRect(px(FIELD_RECT.x), py(s.y), FIELD_RECT.w * scale, s.h * scale + 0.5)
  })
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = Math.max(2, 0.32 * scale)
  for (const shape of pitchShapes()) {
    ctx.beginPath()
    switch (shape.t) {
      case 'rect':
        ctx.strokeRect(px(shape.x), py(shape.y), shape.w * scale, shape.h * scale)
        break
      case 'line':
        ctx.moveTo(px(shape.x1), py(shape.y1))
        ctx.lineTo(px(shape.x2), py(shape.y2))
        ctx.stroke()
        break
      case 'circle':
        ctx.arc(px(shape.cx), py(shape.cy), shape.r * scale, 0, Math.PI * 2)
        ctx.stroke()
        break
      case 'arc':
        ctx.arc(px(shape.cx), py(shape.cy), shape.r * scale, shape.a0, shape.a1)
        ctx.stroke()
        break
      case 'dot':
        ctx.arc(px(shape.cx), py(shape.cy), shape.r * scale, 0, Math.PI * 2)
        ctx.fill()
        break
    }
  }
  ctx.restore()
}

function drawToken(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  player: Player | undefined,
  label: string,
  colors: { shirt: string; ink: string },
  captain: boolean,
) {
  // Sombra suave
  ctx.beginPath()
  ctx.arc(cx, cy + r * 0.12, r, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  if (player) {
    ctx.fillStyle = colors.shirt
    ctx.fill()
    ctx.lineWidth = r * 0.09
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.stroke()
    ctx.fillStyle = colors.ink
    ctx.font = `700 ${Math.round(r * 0.95)}px ${DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(player.number ?? initials(player.name)), cx, cy + r * 0.05)
  } else {
    ctx.setLineDash([r * 0.25, r * 0.18])
    ctx.lineWidth = r * 0.08
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.font = `600 ${Math.round(r * 0.6)}px ${DISPLAY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, cx, cy + r * 0.04)
  }

  if (captain) {
    const br = r * 0.36
    ctx.beginPath()
    ctx.arc(cx + r * 0.78, cy - r * 0.78, br, 0, Math.PI * 2)
    ctx.fillStyle = CHALK
    ctx.fill()
    ctx.fillStyle = BG
    ctx.font = `700 ${Math.round(br * 1.3)}px ${DISPLAY}`
    ctx.fillText('C', cx + r * 0.78, cy - r * 0.76)
  }

  // Debajo: nombre y posición ("Unai POR"), o solo la posición si no tiene nombre
  if (player) {
    const nameFont = `600 ${Math.round(r * 0.62)}px ${BODY}`
    const posFont = `700 ${Math.round(r * 0.64)}px ${DISPLAY}`
    const name = player.name.trim() ? shortName(player.name, 12) : ''
    ctx.font = nameFont
    const nameText = name ? fit(ctx, name, r * 3) : ''
    const nameW = name ? ctx.measureText(nameText).width : 0
    ctx.font = posFont
    const posW = ctx.measureText(label).width
    const gap = name ? r * 0.26 : 0
    const pad = r * 0.24
    const th = r * 0.92
    const tw = nameW + gap + posW + pad * 2
    const tx = cx - tw / 2
    const ty = cy + r * 1.2
    roundRect(ctx, tx, ty, tw, th, th * 0.32)
    ctx.fillStyle = 'rgba(10,14,12,0.78)'
    ctx.fill()
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    if (name) {
      ctx.font = nameFont
      ctx.fillStyle = TEXT
      ctx.fillText(nameText, tx + pad, ty + th / 2 + 1)
    }
    ctx.font = posFont
    ctx.fillStyle = CHALK
    ctx.fillText(label, tx + pad + nameW + gap, ty + th / 2 + 1)
  }
}

export async function renderLineupImage({ team, lineup, state, players }: ExportInput): Promise<Blob> {
  // Asegura que las fuentes están cargadas antes de dibujar
  await Promise.all([
    document.fonts.load(`700 40px ${DISPLAY}`),
    document.fonts.load(`600 40px ${DISPLAY}`),
    document.fonts.load(`600 20px ${BODY}`),
    document.fonts.load(`500 20px ${BODY}`),
  ]).catch(() => undefined)

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)

  // Cabecera: equipo, nombre de la alineación y datos del partido
  const pad = 56
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = CHALK
  ctx.font = `600 30px ${DISPLAY}`
  const meta = [
    lineup.systemName,
    lineup.opponent ? `vs ${lineup.opponent}` : '',
    formatMatchDate(lineup.matchDate),
    MODALITIES[lineup.modality].label,
  ]
    .filter(Boolean)
    .join('  ·  ')
    .toUpperCase()
  ctx.fillText(fit(ctx, meta, W - pad * 2 - 110), pad, 92)
  ctx.fillStyle = TEXT
  ctx.font = `700 76px ${DISPLAY}`
  ctx.fillText(fit(ctx, team.name.toUpperCase(), W - pad * 2), pad, 168)
  ctx.fillStyle = MUTED
  ctx.font = `500 34px ${BODY}`
  ctx.fillText(fit(ctx, lineup.name, W - pad * 2), pad, 216)

  const bench = state.bench.map((id) => players.get(id)).filter((p): p is Player => !!p)
  const view = lineup.view
  const top = 252

  // Campo: completo a la izquierda con suplentes a la derecha; medio campo
  // centrado con los suplentes debajo
  let pitch: { x: number; y: number; w: number; h: number }
  if (view === 'full') {
    const h = H - top - 96
    const w = h * (VIEWBOX.full.w / VIEWBOX.full.h)
    pitch = { x: pad - 8, y: top, w, h }
  } else {
    const w = 770
    pitch = { x: (W - w) / 2, y: top, w, h: w * (VIEWBOX.half.h / VIEWBOX.half.w) }
  }
  drawPitch(ctx, pitch.x, pitch.y, pitch.w, pitch.h, view)

  const r = pitch.w * (view === 'full' ? 0.056 : 0.05)

  // Primero el rival (debajo) y después nuestro equipo
  const rivalInk = inkFor(lineup.rivalColor)
  for (const rival of lineup.rivals) {
    // Igual que las fichas propias: x, y en % del campo que se ve
    const cx = pitch.x + (rival.x / 100) * pitch.w
    const cy = pitch.y + (rival.y / 100) * pitch.h
    ctx.beginPath()
    ctx.arc(cx, cy + r * 0.12, r * 0.92, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2)
    ctx.fillStyle = lineup.rivalColor
    ctx.fill()
    ctx.lineWidth = r * 0.08
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.stroke()
    if (rival.number != null) {
      ctx.fillStyle = rivalInk
      ctx.font = `700 ${Math.round(r * 0.86)}px ${DISPLAY}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(rival.number), cx, cy + r * 0.05)
    }
  }

  for (const slot of state.slots) {
    const player = slot.playerId ? players.get(slot.playerId) : undefined
    const colors = slot.label === 'POR' ? { shirt: team.gkColor, ink: '#111111' } : { shirt: team.shirtColor, ink: team.numberColor }
    drawToken(
      ctx,
      pitch.x + (slot.x / 100) * pitch.w,
      pitch.y + (slot.y / 100) * pitch.h,
      r,
      player,
      slot.label,
      colors,
      !!player && state.captainId === player.id,
    )
  }

  // Suplentes
  const drawBenchList = (x: number, y: number, colWidth: number, columns: number, maxRows: number) => {
    ctx.textAlign = 'left'
    ctx.fillStyle = CHALK
    ctx.font = `600 28px ${DISPLAY}`
    ctx.fillText(`SUPLENTES${bench.length ? ` (${bench.length})` : ''}`, x, y)
    if (bench.length === 0) {
      ctx.fillStyle = MUTED
      ctx.font = `500 26px ${BODY}`
      ctx.fillText('Sin suplentes', x, y + 46)
      return
    }
    const rowH = 50
    const capacity = columns * maxRows
    // Si no caben todos, el último hueco indica cuántos faltan
    const shown = bench.length > capacity ? bench.slice(0, capacity - 1) : bench
    if (bench.length > capacity) {
      const col = Math.floor((capacity - 1) / maxRows)
      const row = (capacity - 1) % maxRows
      ctx.fillStyle = MUTED
      ctx.font = `500 26px ${BODY}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`+${bench.length - capacity + 1} más`, x + col * colWidth + 6, y + 30 + row * rowH + 19)
      ctx.textBaseline = 'alphabetic'
    }
    shown.forEach((p, i) => {
      const col = Math.floor(i / maxRows)
      const row = i % maxRows
      const bx = x + col * colWidth
      const by = y + 30 + row * rowH
      const keeper = p.position === 'POR'
      ctx.fillStyle = keeper ? team.gkColor : team.shirtColor
      ctx.beginPath()
      ctx.arc(bx + 18, by + 18, 18, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = keeper ? '#111111' : team.numberColor
      ctx.font = `700 20px ${DISPLAY}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(p.number ?? initials(p.name)), bx + 18, by + 19)
      ctx.textAlign = 'left'
      ctx.fillStyle = TEXT
      ctx.font = `500 26px ${BODY}`
      ctx.fillText(fit(ctx, playerLabel(p), colWidth - 64), bx + 48, by + 19)
      ctx.textBaseline = 'alphabetic'
    })
  }

  if (view === 'full') {
    const x = pitch.x + pitch.w + 40
    drawBenchList(x, top + 28, W - x - pad, 1, 17)
  } else {
    drawBenchList(pad, pitch.y + pitch.h + 52, (W - pad * 2) / 3, 3, 3)
  }

  // Firma discreta arriba a la derecha
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = 'rgba(237,242,238,0.38)'
  ctx.font = `600 26px ${DISPLAY}`
  ctx.fillText(APP_NAME.toUpperCase(), W - pad, 92)

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No se pudo crear la imagen'))), 'image/png'),
  )
}
