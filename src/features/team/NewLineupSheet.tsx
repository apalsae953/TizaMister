import { useEffect, useMemo, useState } from 'react'
import { autofill } from '../../domain/autofill'
import { DEFAULT_RIVAL_COLOR } from '../../domain/board'
import { defaultPreset, presetsFor } from '../../domain/formations'
import { LIMITS } from '../../domain/limits'
import { lineupFromSystem } from '../../domain/lineupOps'
import type { Modality, PitchView, Player, SystemDef } from '../../domain/types'
import type { LineupInput } from '../../data/lineups'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { TextField } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { Eyebrow } from '../../ui/bits'
import { PitchThumb } from '../pitch/PitchThumb'

const FREE_ID = 'libre'

interface Props {
  open: boolean
  onClose: () => void
  modality: Modality
  players: Player[]
  customSystems: SystemDef[]
  suggestedName: string
  /** Sistema elegido de antemano (desde la pestaña Sistemas) */
  presetSystem?: SystemDef | null
  onCreate: (input: LineupInput) => void
}

/** Crear alineación: nombre, sistema y, si se quiere, rellenarla con la plantilla */
export function NewLineupSheet({ open, onClose, modality, players, customSystems, suggestedName, presetSystem, onCreate }: Props) {
  // "Libre": campo vacío para colocar las fichas a mano
  const systems = useMemo<SystemDef[]>(
    () => [
      { id: FREE_ID, name: 'Libre', modality, slots: [], custom: false, group: '' },
      ...customSystems.filter((s) => s.modality === modality),
      ...presetsFor(modality),
    ],
    [customSystems, modality],
  )
  const [name, setName] = useState('')
  const [opponent, setOpponent] = useState('')
  const [matchDate, setMatchDate] = useState('')
  const [systemId, setSystemId] = useState(defaultPreset(modality).id)
  const [view, setView] = useState<PitchView>('full')
  const [fill, setFill] = useState(true)

  useEffect(() => {
    if (!open) return
    setName('')
    setOpponent('')
    setMatchDate('')
    // Sin plantilla, lo más sencillo es empezar con el campo vacío
    setSystemId(presetSystem?.id ?? (players.length > 0 ? defaultPreset(modality).id : FREE_ID))
    setFill(players.length > 0)
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const system = systems.find((s) => s.id === systemId) ?? presetSystem ?? defaultPreset(modality)

  const create = () => {
    const empty = lineupFromSystem(system.slots)
    const state = fill && players.length > 0 ? autofill(empty.slots, players) : empty
    onCreate({
      name: (name.trim() || suggestedName).slice(0, LIMITS.lineupName),
      modality,
      systemName: system.id === FREE_ID ? '' : system.name,
      view,
      slots: state.slots,
      bench: state.bench,
      captainId: null,
      rivals: [],
      rivalColor: DEFAULT_RIVAL_COLOR,
      opponent: opponent.trim(),
      matchDate,
      notes: '',
      favorite: false,
    })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nueva alineación"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={create}>
            Crear y abrir
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          create()
        }}
      >
        <TextField
          label="Nombre"
          value={name}
          placeholder={suggestedName}
          maxLength={LIMITS.lineupName}
          onChange={(e) => setName(e.target.value)}
          hint="Por ejemplo: “Jornada 12”, “Titular de gala”, “Plan B”"
          enterKeyHint="done"
        />
        <div className="form__row">
          <TextField
            label="Rival"
            value={opponent}
            placeholder="Opcional"
            maxLength={LIMITS.opponent}
            onChange={(e) => setOpponent(e.target.value)}
          />
          <TextField label="Fecha" type="date" value={matchDate} onChange={(e) => setMatchDate(e.target.value)} />
        </div>
      </form>

      <div className="sheet__section">
        <Eyebrow aside={<small className="muted">{system.nick ?? ''}</small>}>Sistema</Eyebrow>
        <div className="system-pick">
          <PitchThumb slots={system.slots} className="system-pick__preview" />
          <div className="chips chips--dense" role="radiogroup" aria-label="Sistema">
            {systems.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={s.id === system.id}
                className={`chip chip--sm${s.custom ? ' chip--mine' : ''}`}
                onClick={() => setSystemId(s.id)}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="sheet__section form">
        <div className="field">
          <span className="field__label">Vista</span>
          <Segmented
            label="Vista del campo"
            value={view}
            onChange={setView}
            options={[
              { value: 'full', label: 'Campo entero' },
              { value: 'half', label: 'Medio campo' },
            ]}
          />
        </div>
        <label className="switch-row">
          <span>
            <span className="switch-row__title">Rellenar con mi plantilla</span>
            <span className="switch-row__hint">
              {players.length > 0
                ? 'Cada jugador disponible en su línea; luego lo ajustas a mano'
                : 'Añade jugadores en Plantilla para usarlo'}
            </span>
          </span>
          <input
            type="checkbox"
            className="switch"
            checked={fill && players.length > 0}
            disabled={players.length === 0}
            onChange={(e) => setFill(e.target.checked)}
          />
        </label>
      </div>
    </Sheet>
  )
}
