import { useCallback, useState } from 'react'

const MAX_STEPS = 100

interface History<T> {
  past: T[]
  present: T
  future: T[]
}

/** Estado con deshacer/rehacer (hasta 100 pasos) */
export function useHistory<T>(initial: T) {
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] })

  /** Aplica un cambio que se puede deshacer */
  const update = useCallback((fn: (current: T) => T | null) => {
    setHistory((h) => {
      const next = fn(h.present)
      if (next === null || next === h.present) return h
      return { past: [...h.past, h.present].slice(-MAX_STEPS), present: next, future: [] }
    })
  }, [])

  /** Sustituye el estado sin crear un paso (limpiezas automáticas) */
  const replace = useCallback((fn: (current: T) => T) => {
    setHistory((h) => {
      const next = fn(h.present)
      return next === h.present ? h : { ...h, present: next }
    })
  }, [])

  const undo = useCallback(() => {
    setHistory((h) =>
      h.past.length === 0
        ? h
        : { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] },
    )
  }, [])

  const redo = useCallback(() => {
    setHistory((h) =>
      h.future.length === 0 ? h : { past: [...h.past, h.present], present: h.future[0], future: h.future.slice(1) },
    )
  }, [])

  return {
    present: history.present,
    update,
    replace,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  }
}
