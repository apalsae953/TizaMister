import { Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { PlayerInput } from '../../data/players'
import { LIMITS } from '../../domain/limits'
import { POSITION_GROUPS, ROLES_BY_GROUP, STATUS_INFO, STATUS_ORDER } from '../../domain/positions'
import type { Foot, Player, PositionGroup } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Chips, Segmented } from '../../ui/Choice'
import { Field, TextArea, TextField } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { playerLabel } from '../../lib/format'

export const EMPTY_PLAYER: PlayerInput = {
  name: '',
  number: null,
  position: 'MED',
  role: '',
  status: 'ok',
  foot: null,
  notes: '',
}

interface Props {
  open: boolean
  onClose: () => void
  /** Jugador a editar; null para uno nuevo */
  player: Player | null
  /** Resto de la plantilla, para avisar de dorsales repetidos */
  squad: Player[]
  defaultPosition?: PositionGroup
  onSave: (input: PlayerInput, addAnother: boolean) => void
  onDelete?: () => void
}

/** Alta y edición de un jugador */
export function PlayerSheet({ open, onClose, player, squad, defaultPosition, onSave, onDelete }: Props) {
  const [draft, setDraft] = useState<PlayerInput>(EMPTY_PLAYER)
  const [numberText, setNumberText] = useState('')
  const [formKey, setFormKey] = useState(0)

  const reset = (base: PlayerInput) => {
    setDraft(base)
    setNumberText(base.number === null ? '' : String(base.number))
    setFormKey((k) => k + 1)
  }

  useEffect(() => {
    if (!open) return
    reset(player ? { ...player } : { ...EMPTY_PLAYER, position: defaultPosition ?? 'MED' })
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, player?.id])

  const set = (patch: Partial<PlayerInput>) => setDraft((d) => ({ ...d, ...patch }))
  const parsedNumber = numberText.trim() === '' ? null : Number.parseInt(numberText, 10)
  const numberInvalid = parsedNumber !== null && (Number.isNaN(parsedNumber) || parsedNumber < 0 || parsedNumber > 99)
  const duplicate =
    parsedNumber !== null && !numberInvalid
      ? squad.find((p) => p.number === parsedNumber && p.id !== player?.id)
      : undefined

  // Basta con el nombre o con el dorsal
  const missing = !draft.name.trim() && parsedNumber === null

  const submit = (addAnother: boolean) => {
    if (missing || numberInvalid) return
    onSave({ ...draft, number: parsedNumber }, addAnother)
    if (addAnother) reset({ ...EMPTY_PLAYER, position: draft.position })
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={player ? 'Editar jugador' : 'Nuevo jugador'}
      size="md"
      footer={
        <>
          {player && onDelete ? (
            <Button variant="ghost" icon={<Trash2 size={18} />} onClick={onDelete} className="btn--danger-text">
              Eliminar
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => submit(true)} disabled={missing || numberInvalid}>
              Guardar y añadir otro
            </Button>
          )}
          <Button variant="primary" type="submit" form="player-form" disabled={missing || numberInvalid}>
            Guardar
          </Button>
        </>
      }
    >
      <form
        id="player-form"
        key={formKey}
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          submit(false)
        }}
      >
        <div className="form__row form__row--name">
          <TextField
            label="Nombre"
            value={draft.name}
            maxLength={LIMITS.playerName}
            placeholder="Nombre o apodo"
            autoComplete="off"
            autoCapitalize="words"
            onChange={(e) => set({ name: e.target.value })}
            data-autofocus
          />
          <TextField
            label="Dorsal"
            value={numberText}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            placeholder="—"
            onChange={(e) => setNumberText(e.target.value.replace(/\D/g, ''))}
            error={numberInvalid ? 'Entre 0 y 99' : undefined}
            className="input--number"
          />
        </div>
        {duplicate && <p className="field__hint field__hint--warn">El {parsedNumber} ya lo lleva {playerLabel(duplicate)}.</p>}

        <Field label="Posición">
          {() => (
            <Segmented
              label="Posición"
              value={draft.position}
              onChange={(position) => set({ position, role: '' })}
              options={POSITION_GROUPS.map((g) => ({ value: g.id, label: g.id, ariaLabel: g.label }))}
            />
          )}
        </Field>

        {draft.position !== 'POR' && (
          <Field label="Demarcación (opcional)">
            {() => (
              <Chips
                label="Demarcación"
                value={draft.role || null}
                allowEmpty
                onClear={() => set({ role: '' })}
                onChange={(role) => set({ role })}
                options={ROLES_BY_GROUP[draft.position].map((r) => ({ value: r, label: r }))}
              />
            )}
          </Field>
        )}

        <Field label="Pie">
          {() => (
            <Segmented
              label="Pie dominante"
              value={draft.foot ?? 'none'}
              onChange={(foot) => set({ foot: foot === 'none' ? null : (foot as Foot) })}
              options={[
                { value: 'none', label: '—', ariaLabel: 'Sin indicar' },
                { value: 'R', label: 'Diestro' },
                { value: 'L', label: 'Zurdo' },
                { value: 'B', label: 'Ambos' },
              ]}
            />
          )}
        </Field>

        <Field label="Estado">
          {() => (
            <Chips
              label="Estado"
              value={draft.status}
              onChange={(status) => set({ status })}
              options={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_INFO[s].label }))}
            />
          )}
        </Field>

        <TextArea
          label="Notas"
          value={draft.notes}
          maxLength={LIMITS.playerNotes}
          rows={3}
          placeholder="Ej.: buen juego aéreo, puede jugar de lateral"
          hint="Evita apuntar datos médicos o personales: solo lo que necesitas para entrenar."
          onChange={(e) => set({ notes: e.target.value })}
        />
      </form>
    </Sheet>
  )
}
