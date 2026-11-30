import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { haptic } from '../../lib/device'

// ---------------------------------------------------------------------------
// Arrastrar y soltar con Pointer Events: funciona igual con dedo, ratón y lápiz.
//
// - Mientras se arrastra, una "ficha fantasma" fija sigue al puntero (en táctil
//   va un poco por encima del dedo para que se vea).
// - Al soltar se mira qué hay debajo: otra ficha (intercambio), el banquillo,
//   la papelera (quitar) o el césped (mover).
// - Si apenas se mueve, se considera un toque (abrir opciones).
// ---------------------------------------------------------------------------

export type DragSource =
  | { kind: 'slot'; slotId: string }
  | { kind: 'player'; playerId: string; from: 'bench' | 'out' }
  /** Ficha del rival que ya está en el campo */
  | { kind: 'rival'; rivalId: string }
  /** Ficha nueva desde abajo: de tu equipo o del rival */
  | { kind: 'new'; side: 'mine' | 'rival' }

export type DropTarget =
  | { kind: 'slot'; slotId: string }
  | { kind: 'bench' }
  | { kind: 'trash' }
  | { kind: 'pitch'; x: number; y: number }
  | null

/** ¿Esta ficha puede soltarse encima de un jugador de tu equipo (cambio)? */
const swapsWithSlots = (source: DragSource) =>
  source.kind === 'slot' || source.kind === 'player' || (source.kind === 'new' && source.side === 'mine')

/**
 * Cuánto tiene que tapar la ficha arrastrada a otra para que sea un cambio:
 * distancia entre centros menor que este factor por el diámetro de la ficha.
 * Con el dedo es imposible acertar justo en el círculo (y la ficha va un poco
 * por encima del dedo), así que basta con dejarla "encima" de la otra.
 */
const SWAP_REACH = 0.85

/** Distancia mínima (px) para que un toque se convierta en arrastre */
const DRAG_THRESHOLD = 7
/** En táctil la ficha fantasma va por encima del dedo */
const TOUCH_LIFT = 34

interface Session {
  source: DragSource
  pointerId: number
  pointerType: string
  startX: number
  startY: number
  x: number
  y: number
  active: boolean
  /** 'vertical': en listas con scroll horizontal, solo arrastra si el gesto es vertical */
  axis: 'any' | 'vertical'
}

interface Options {
  pitchRef: RefObject<HTMLElement | null>
  onTap: (source: DragSource) => void
  onDrop: (source: DragSource, target: DropTarget) => void
  /** Texto corto que acompaña a la ficha mientras se arrastra (posición, "Cambio"...) */
  describe?: (source: DragSource, target: DropTarget) => string | null
  /** false: soltar cerca de otra ficha solo mueve (editor de sistemas) */
  swaps?: boolean
}

export function useBoardDrag({ pitchRef, onTap, onDrop, describe, swaps = true }: Options) {
  const [dragging, setDragging] = useState<DragSource | null>(null)
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const ghostRef = useRef<HTMLDivElement | null>(null)
  const session = useRef<Session | null>(null)
  const callbacks = useRef({ onTap, onDrop, describe })
  callbacks.current = { onTap, onDrop, describe }

  const lift = (s: Session) => (s.pointerType === 'touch' ? TOUCH_LIFT : 0)

  const placeGhost = useCallback(() => {
    const s = session.current
    const ghost = ghostRef.current
    if (!s || !ghost) return
    ghost.style.transform = `translate3d(${s.x}px, ${s.y - lift(s)}px, 0) translate(-50%, -50%)`
  }, [])

  /** Jugador de tu equipo que queda tapado por la ficha arrastrada (para el cambio) */
  const slotUnder = useCallback(
    (x: number, y: number, source: DragSource): string | null => {
      const pitch = pitchRef.current
      if (!pitch || !swaps || !swapsWithSlots(source)) return null
      let best: string | null = null
      let bestDistance = Infinity
      for (const token of pitch.querySelectorAll<HTMLElement>('[data-drop="slot"]')) {
        const slotId = token.dataset.slotId
        if (!slotId || (source.kind === 'slot' && source.slotId === slotId)) continue
        const disc = token.querySelector('.token__disc')
        if (!disc) continue
        const rect = disc.getBoundingClientRect()
        const distance = Math.hypot(x - (rect.left + rect.width / 2), y - (rect.top + rect.height / 2))
        if (distance < rect.width * SWAP_REACH && distance < bestDistance) {
          best = slotId
          bestDistance = distance
        }
      }
      return best
    },
    [pitchRef, swaps],
  )

  /** ¿Qué hay bajo el punto (x, y)? */
  const targetAt = useCallback(
    (x: number, y: number, source: DragSource): { key: string | null; target: DropTarget } => {
      const element = document.elementFromPoint(x, y) as HTMLElement | null
      const zone = element?.closest<HTMLElement>('[data-drop]')
      const pitch = pitchRef.current
      const pitchPoint = (): DropTarget => {
        if (!pitch) return null
        const rect = pitch.getBoundingClientRect()
        return { kind: 'pitch', x: ((x - rect.left) / rect.width) * 100, y: ((y - rect.top) / rect.height) * 100 }
      }
      if (!zone) return { key: null, target: null }
      const type = zone.dataset.drop
      if (type === 'bench') return { key: 'bench', target: { kind: 'bench' } }
      if (type === 'trash') return { key: 'trash', target: { kind: 'trash' } }
      if (type === 'slot' || type === 'pitch') {
        // Encima (o casi) de otro jugador: cambio. Si no, se mueve a ese punto.
        const slotId = slotUnder(x, y, source)
        if (slotId) return { key: `slot:${slotId}`, target: { kind: 'slot', slotId } }
        return { key: 'pitch', target: pitchPoint() }
      }
      return { key: null, target: null }
    },
    [pitchRef, slotUnder],
  )

  const finish = useCallback(() => {
    session.current = null
    setDragging(null)
    setHoverKey(null)
    setHint(null)
    document.documentElement.classList.remove('is-dragging')
  }, [])

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const s = session.current
      if (!s || event.pointerId !== s.pointerId) return
      s.x = event.clientX
      s.y = event.clientY
      if (!s.active) {
        const dx = s.x - s.startX
        const dy = s.y - s.startY
        if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
        if (s.axis === 'vertical' && s.pointerType !== 'mouse' && Math.abs(dx) > Math.abs(dy)) {
          // Gesto horizontal en el banquillo: es scroll, no arrastre
          session.current = null
          return
        }
        s.active = true
        document.documentElement.classList.add('is-dragging')
        setDragging(s.source)
        haptic(6)
      }
      event.preventDefault()
      placeGhost()
      const { key, target } = targetAt(s.x, s.y - lift(s), s.source)
      setHoverKey((prev) => (prev === key ? prev : key))
      const text = callbacks.current.describe?.(s.source, target) ?? null
      setHint((prev) => (prev === text ? prev : text))
    }

    const onUp = (event: PointerEvent) => {
      const s = session.current
      if (!s || event.pointerId !== s.pointerId) return
      if (!s.active) {
        finish()
        callbacks.current.onTap(s.source)
        return
      }
      const { target } = targetAt(s.x, s.y - lift(s), s.source)
      finish()
      callbacks.current.onDrop(s.source, target)
    }

    const onCancel = (event: PointerEvent) => {
      if (session.current && event.pointerId === session.current.pointerId) finish()
    }

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [finish, placeGhost, targetAt])

  // Coloca la ficha fantasma en cuanto aparece
  useLayoutEffect(() => {
    if (dragging) placeGhost()
  }, [dragging, placeGhost])

  /** Llamar desde onPointerDown de una ficha o de un jugador del banquillo */
  const begin = useCallback(
    (event: ReactPointerEvent, source: DragSource, axis: 'any' | 'vertical' = 'any') => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      if (session.current) return
      session.current = {
        source,
        pointerId: event.pointerId,
        pointerType: event.pointerType,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        active: false,
        axis,
      }
      // En ratón evita seleccionar texto al arrastrar
      if (event.pointerType === 'mouse') event.preventDefault()
    },
    [],
  )

  return { dragging, hoverKey, hint, ghostRef, begin }
}
