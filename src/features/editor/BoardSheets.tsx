import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { LIMITS } from '../../domain/limits'
import type { Rival } from '../../domain/types'
import { inkFor } from '../../lib/color'
import { parseNumber } from '../../lib/format'
import { Button } from '../../ui/Button'
import { TextField } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { KEEPERS, SHIRTS, Swatches } from '../team/TeamForm'
import { ActionItem, ActionList } from './EditorSheets'

// ---------------------------------------------------------------------------
// Tu equipo / Rival: nombre, color y añadir fichas sin arrastrar
// ---------------------------------------------------------------------------
interface SideSheetProps {
  open: boolean
  onClose: () => void
  side: 'mine' | 'rival'
  name: string
  color: string
  keeperColor?: string
  /** Fichas de este lado que hay en el campo, y el máximo */
  count: number
  max: number
  onName: (name: string) => void
  onColor: (color: string) => void
  onKeeperColor?: (color: string) => void
  onAdd: () => void
}

export function SideSheet({
  open,
  onClose,
  side,
  name,
  color,
  keeperColor,
  count,
  max,
  onName,
  onColor,
  onKeeperColor,
  onAdd,
}: SideSheetProps) {
  const [draft, setDraft] = useState(name)
  useEffect(() => {
    if (open) setDraft(name)
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const commit = () => {
    const value = draft.trim()
    if (value !== name.trim()) onName(value)
  }
  const close = () => {
    commit()
    onClose()
  }
  const mine = side === 'mine'
  const full = count >= max

  return (
    <Sheet
      open={open}
      onClose={close}
      title={mine ? 'Tu equipo' : 'Rival'}
      subtitle={`${count} de ${max} en el campo`}
      size="sm"
      footer={
        <Button
          variant="primary"
          block
          icon={<Plus size={18} />}
          onClick={() => {
            commit()
            onAdd()
          }}
          disabled={full}
        >
          {full ? 'El campo ya está completo' : 'Añadir uno al campo'}
        </Button>
      }
    >
      <div className="side-sheet">
        <span className="side-sheet__disc" style={{ background: color, color: inkFor(color) }} aria-hidden="true">
          {mine ? '10' : '9'}
        </span>
        <p className="side-sheet__text">
          Arrastra esta ficha desde abajo hasta el campo para añadir {mine ? 'a un jugador' : 'a un rival'}. Después
          puedes moverla donde quieras.
        </p>
      </div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          commit()
          ;(document.activeElement as HTMLElement | null)?.blur()
        }}
      >
        <TextField
          label={mine ? 'Nombre del equipo' : 'Nombre del rival'}
          value={draft}
          placeholder={mine ? 'Mi equipo' : 'Rival'}
          maxLength={mine ? LIMITS.teamName : LIMITS.opponent}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
        />
        <Swatches label="Color" value={color} colors={SHIRTS} onChange={onColor} />
        {mine && keeperColor && onKeeperColor && (
          <Swatches label="Portero" value={keeperColor} colors={KEEPERS} onChange={onKeeperColor} />
        )}
      </form>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Una ficha del rival: dorsal y quitar
// ---------------------------------------------------------------------------
interface RivalSheetProps {
  open: boolean
  onClose: () => void
  rival: Rival | null
  name: string
  onNumber: (number: number | null) => void
  onRemove: () => void
}

export function RivalSheet({ open, onClose, rival, name, onNumber, onRemove }: RivalSheetProps) {
  const [text, setText] = useState('')
  useEffect(() => {
    if (open) setText(rival?.number != null ? String(rival.number) : '')
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rival?.id])

  const commit = () => {
    if (!rival) return
    const value = parseNumber(text)
    if (value !== rival.number) onNumber(value)
  }
  const close = () => {
    commit()
    onClose()
  }

  return (
    <Sheet open={open} onClose={close} title={name || 'Rival'} subtitle="Ficha del rival" size="sm">
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          close()
        }}
      >
        <TextField
          label="Dorsal"
          value={text}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={2}
          placeholder="—"
          enterKeyHint="done"
          className="input--number"
          onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
          onBlur={commit}
        />
      </form>
      <div className="sheet__section">
        <ActionList>
          <ActionItem icon={<Trash2 size={20} />} label="Quitar del campo" onClick={onRemove} danger />
        </ActionList>
      </div>
    </Sheet>
  )
}
