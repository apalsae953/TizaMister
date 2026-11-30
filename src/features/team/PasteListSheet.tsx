import { useEffect, useMemo, useState } from 'react'
import { parseSquadList } from '../../domain/squadParse'
import { POSITION_GROUPS } from '../../domain/positions'
import type { PositionGroup } from '../../domain/types'
import type { PlayerInput } from '../../data/players'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { Field, TextArea } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { EMPTY_PLAYER } from './PlayerSheet'

const EXAMPLE = `1 Unai portero
2 Hugo lateral
4 Iker DFC
8 Pablo
9 Leo delantero`

/** Añadir muchos jugadores de golpe pegando una lista (de WhatsApp, Excel…) */
export function PasteListSheet({
  open,
  onClose,
  onAdd,
}: {
  open: boolean
  onClose: () => void
  onAdd: (players: PlayerInput[]) => void
}) {
  const [text, setText] = useState('')
  const [fallback, setFallback] = useState<PositionGroup>('MED')
  useEffect(() => {
    if (open) setText('')
  }, [open])

  const parsed = useMemo(() => parseSquadList(text), [text])

  const add = () => {
    onAdd(parsed.map((p) => ({ ...EMPTY_PLAYER, name: p.name, number: p.number, position: p.position ?? fallback })))
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Pegar lista de jugadores"
      subtitle="Uno por línea. El dorsal y la posición son opcionales."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={add} disabled={parsed.length === 0}>
            {parsed.length === 0 ? 'Añadir' : `Añadir ${parsed.length} jugador${parsed.length === 1 ? '' : 'es'}`}
          </Button>
        </>
      }
    >
      <div className="form">
        <TextArea
          label="Lista"
          value={text}
          rows={8}
          placeholder={EXAMPLE}
          onChange={(e) => setText(e.target.value)}
          data-autofocus
          spellCheck={false}
        />
        <Field label="Si no pone la posición, ponerle de…">
          {() => (
            <Segmented
              label="Posición por defecto"
              value={fallback}
              onChange={setFallback}
              options={POSITION_GROUPS.map((g) => ({ value: g.id, label: g.id, ariaLabel: g.label }))}
            />
          )}
        </Field>
        {parsed.length > 0 && (
          <ul className="paste-preview" aria-label="Vista previa">
            {parsed.slice(0, 40).map((p, i) => (
              <li key={i}>
                <span className="paste-preview__num">{p.number ?? '—'}</span>
                <span className="paste-preview__name">{p.name}</span>
                <span className="tag">{p.position ?? fallback}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Sheet>
  )
}
