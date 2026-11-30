import {
  ArrowLeftRight,
  Armchair,
  Check,
  Crown,
  Download,
  RefreshCw,
  Save,
  Search,
  Share2,
  UserMinus,
  UserRoundPlus,
  Wand2,
} from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { LIMITS } from '../../domain/limits'
import { locatePlayer } from '../../domain/lineupOps'
import { POSITION_GROUPS } from '../../domain/positions'
import { groupSystems, presetsFor } from '../../domain/formations'
import type { LineupState, Modality, Player, Slot, SystemDef, Team } from '../../domain/types'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { TextArea, TextField } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { Eyebrow, Spinner } from '../../ui/bits'
import { parseNumber, playerLabel } from '../../lib/format'
import { PitchThumb } from '../pitch/PitchThumb'
import { PlayerRow } from '../team/PlayerRow'

// Etiquetas de posición que se pueden asignar a un hueco
const SLOT_LABELS = ['POR', 'LI', 'DFC', 'LD', 'CAI', 'CAD', 'MCD', 'MC', 'MCO', 'MI', 'MD', 'EI', 'DC', 'ED', 'SD', 'CIE', 'ALA', 'PIV']

function LabelPicker({ value, onPick }: { value: string; onPick: (label: string) => void }) {
  return (
    <div className="chips chips--dense" role="radiogroup" aria-label="Posición del hueco">
      {SLOT_LABELS.map((label) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={label === value}
          className="chip chip--sm"
          onClick={() => onPick(label)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

/** Lista de acciones grandes y cómodas para el dedo */
export function ActionList({ children }: { children: ReactNode }) {
  return <div className="actions">{children}</div>
}

export function ActionItem({
  icon,
  label,
  hint,
  onClick,
  danger,
}: {
  icon: ReactNode
  label: string
  hint?: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button type="button" className={`action${danger ? ' action--danger' : ''}`} onClick={onClick}>
      <span className="action__icon">{icon}</span>
      <span className="action__text">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </span>
    </button>
  )
}

// ---------------------------------------------------------------------------
// Opciones de un jugador que está en el campo
// ---------------------------------------------------------------------------
interface SlotSheetProps {
  open: boolean
  onClose: () => void
  slot: Slot | null
  player: Player | null
  isCaptain: boolean
  onRename: (name: string, number: number | null) => void
  onChange: () => void
  onSwap: () => void
  onBench: () => void
  onCaptain: () => void
  onRemove: () => void
  onLabel: (label: string) => void
}

export function SlotSheet(props: SlotSheetProps) {
  const { open, onClose, slot, player, isCaptain, onRename } = props
  // Nombre y dorsal se editan aquí mismo y se guardan al salir del campo de texto
  const [name, setName] = useState('')
  const [numberText, setNumberText] = useState('')
  useEffect(() => {
    if (!open || !player) return
    setName(player.name)
    setNumberText(player.number != null ? String(player.number) : '')
    // Solo al abrir o al cambiar de jugador
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, player?.id])

  const commit = () => {
    if (!player) return
    const number = numberText.trim() === '' ? null : (parseNumber(numberText) ?? player.number)
    if (name.trim() !== player.name.trim() || number !== player.number) onRename(name.trim(), number)
  }
  const close = () => {
    commit()
    onClose()
  }
  const act = (action: () => void) => () => {
    commit()
    action()
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={player ? playerLabel(player) : 'Jugador'}
      subtitle={slot ? `Juega de ${slot.label}` : undefined}
    >
      {player && (
        <form
          className="form quick-edit"
          onSubmit={(e) => {
            e.preventDefault()
            commit()
            ;(document.activeElement as HTMLElement | null)?.blur()
          }}
        >
          <div className="form__row form__row--name">
          <TextField
            label="Nombre"
            value={name}
            placeholder="Escribe su nombre"
            maxLength={LIMITS.playerName}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            onChange={(e) => setName(e.target.value)}
            onBlur={commit}
          />
          <TextField
            label="Dorsal"
            value={numberText}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={2}
            placeholder="—"
            enterKeyHint="done"
            className="input--number"
            onChange={(e) => setNumberText(e.target.value.replace(/\D/g, ''))}
            onBlur={commit}
          />
          </div>
          {/* Enter en el móvil guarda */}
          <button type="submit" hidden />
        </form>
      )}
      <ActionList>
        <ActionItem icon={<Armchair size={20} />} label="Mandar al banquillo" onClick={act(props.onBench)} />
        <ActionItem
          icon={<Crown size={20} />}
          label={isCaptain ? 'Quitar la capitanía' : 'Nombrar capitán'}
          onClick={act(props.onCaptain)}
        />
        <ActionItem icon={<UserRoundPlus size={20} />} label="Cambiar por otro jugador" onClick={act(props.onChange)} />
        <ActionItem
          icon={<ArrowLeftRight size={20} />}
          label="Intercambiar con otro del campo"
          hint="Después toca al compañero"
          onClick={act(props.onSwap)}
        />
        <ActionItem icon={<UserMinus size={20} />} label="Quitar del campo" onClick={act(props.onRemove)} danger />
      </ActionList>
      {slot && (
        <div className="sheet__section">
          <Eyebrow>Posición en el campo</Eyebrow>
          <LabelPicker value={slot.label} onPick={props.onLabel} />
        </div>
      )}
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Elegir jugador para un hueco
// ---------------------------------------------------------------------------
interface PickerProps {
  open: boolean
  onClose: () => void
  slot: Slot | null
  players: Player[]
  state: LineupState
  team: Team
  onPick: (playerId: string) => void
  onLabel: (label: string) => void
}

export function PlayerPickerSheet({ open, onClose, slot, players, state, team, onPick, onLabel }: PickerProps) {
  const [query, setQuery] = useState('')
  useEffect(() => {
    if (open) setQuery('')
  }, [open])

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (p: Player) => !q || p.name.toLowerCase().includes(q) || String(p.number ?? '') === q
    const bench: Player[] = []
    const out: Player[] = []
    const onPitch: Player[] = []
    for (const p of players.filter(match)) {
      const where = locatePlayer(state, p.id).where
      if (where === 'bench') bench.push(p)
      else if (where === 'out') out.push(p)
      else if (p.id !== slot?.playerId) onPitch.push(p)
    }
    return [
      { title: 'Banquillo', hint: 'Entra y el titular se sienta', items: bench },
      { title: 'No convocados', hint: 'Entra y el titular pasa al banquillo', items: out },
      { title: 'En el campo', hint: 'Se intercambian las posiciones', items: onPitch },
    ].filter((s) => s.items.length > 0)
  }, [players, state, slot, query])

  const slotLabel = (playerId: string) => state.slots.find((s) => s.playerId === playerId)?.label

  return (
    <Sheet open={open} onClose={onClose} title="Elegir jugador" subtitle={slot ? `Para la posición ${slot.label}` : undefined}>
      {players.length > 12 && (
        <div className="search">
          <Search size={18} aria-hidden="true" />
          <input
            className="search__input"
            type="search"
            placeholder="Buscar por nombre o dorsal"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
            aria-label="Buscar jugador"
          />
        </div>
      )}
      {players.length === 0 && <p className="sheet__text">Todavía no hay jugadores en la plantilla.</p>}
      {sections.map((section) => (
        <div key={section.title} className="sheet__section">
          <Eyebrow aside={<small className="muted">{section.hint}</small>}>{section.title}</Eyebrow>
          <div className="rows">
            {section.items.map((p) => (
              <PlayerRow
                key={p.id}
                player={p}
                team={team}
                onClick={() => onPick(p.id)}
                trailing={slotLabel(p.id) ? <span className="tag">{slotLabel(p.id)}</span> : undefined}
              />
            ))}
          </div>
        </div>
      ))}
      {slot && (
        <div className="sheet__section">
          <Eyebrow>Posición del hueco</Eyebrow>
          <LabelPicker value={slot.label} onPick={onLabel} />
        </div>
      )}
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Convocatoria: quién juega, quién está en el banquillo y quién se queda fuera
// ---------------------------------------------------------------------------
interface SquadSheetProps {
  open: boolean
  onClose: () => void
  players: Player[]
  state: LineupState
  team: Team
  onToggle: (playerId: string, called: boolean) => void
  onAutofill: () => void
  onClearPitch: () => void
}

export function SquadSheet({ open, onClose, players, state, team, onToggle, onAutofill, onClearPitch }: SquadSheetProps) {
  const starters = state.slots.filter((s) => s.playerId).length
  const out = players.length - starters - state.bench.length
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Convocatoria"
      subtitle={`${starters} titulares · ${state.bench.length} suplentes · ${Math.max(0, out)} fuera`}
      size="lg"
    >
      <div className="sheet__toolbar">
        <Button size="sm" icon={<Wand2 size={16} />} onClick={onAutofill}>
          Rellenar automáticamente
        </Button>
        <Button size="sm" variant="ghost" icon={<RefreshCw size={16} />} onClick={onClearPitch}>
          Vaciar el campo
        </Button>
      </div>
      {players.length === 0 && <p className="sheet__text">Añade jugadores en la pestaña Plantilla.</p>}
      {POSITION_GROUPS.map((group) => {
        const items = players.filter((p) => p.position === group.id)
        if (items.length === 0) return null
        return (
          <div key={group.id} className="sheet__section">
            <Eyebrow>{group.plural}</Eyebrow>
            <div className="rows">
              {items.map((p) => {
                const where = locatePlayer(state, p.id)
                const called = where.where !== 'out'
                const sub =
                  where.where === 'slot'
                    ? `Titular · ${where.slot.label}`
                    : where.where === 'bench'
                      ? 'Suplente'
                      : 'No convocado'
                return (
                  <label key={p.id} className="prow prow--check">
                    <PlayerRow player={p} team={team} sub={sub} dimmed={!called} />
                    <input
                      type="checkbox"
                      className="check"
                      checked={called}
                      onChange={(e) => onToggle(p.id, e.target.checked)}
                      aria-label={`Convocar a ${playerLabel(p)}`}
                    />
                  </label>
                )
              })}
            </div>
          </div>
        )
      })}
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Cambiar de sistema
// ---------------------------------------------------------------------------
interface SystemSheetProps {
  open: boolean
  onClose: () => void
  modality: Modality
  current: string
  custom: SystemDef[]
  onPick: (system: SystemDef) => void
  onResetPositions: (() => void) | null
  onSaveAsSystem: () => void
}

export function SystemGrid({
  systems,
  current,
  onPick,
}: {
  systems: SystemDef[]
  current?: string
  onPick: (system: SystemDef) => void
}) {
  return (
    <div className="sys-grid">
      {systems.map((system) => (
        <button
          key={system.id}
          type="button"
          className={`sys-card${system.name === current ? ' is-current' : ''}`}
          onClick={() => onPick(system)}
          aria-pressed={system.name === current}
        >
          <PitchThumb slots={system.slots} />
          <span className="sys-card__name">{system.name}</span>
          {system.nick && <span className="sys-card__nick">{system.nick}</span>}
          {system.name === current && (
            <span className="sys-card__check" aria-hidden="true">
              <Check size={14} />
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

export function SystemSheet({ open, onClose, modality, current, custom, onPick, onResetPositions, onSaveAsSystem }: SystemSheetProps) {
  const mine = custom.filter((s) => s.modality === modality)
  const [tab, setTab] = useState<'presets' | 'mine'>('presets')
  const groups = groupSystems(presetsFor(modality))
  return (
    <Sheet open={open} onClose={onClose} title="Sistema" subtitle="Los jugadores se recolocan en el puesto más cercano" size="lg">
      <div className="sheet__toolbar">
        <Segmented
          label="Tipo de sistema"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'presets', label: 'Predefinidos' },
            { value: 'mine', label: `Mis sistemas${mine.length ? ` (${mine.length})` : ''}` },
          ]}
        />
      </div>
      {tab === 'presets' &&
        groups.map((g) => (
          <div key={g.group} className="sheet__section">
            <Eyebrow>{g.group}</Eyebrow>
            <SystemGrid systems={g.items} current={current} onPick={onPick} />
          </div>
        ))}
      {tab === 'mine' && (
        <div className="sheet__section">
          {mine.length === 0 ? (
            <p className="sheet__text">
              Coloca a los jugadores como quieras y guárdalo con “Guardar como sistema”. Lo tendrás para todas tus
              alineaciones.
            </p>
          ) : (
            <SystemGrid systems={mine} current={current} onPick={onPick} />
          )}
        </div>
      )}
      <div className="sheet__section">
        <ActionList>
          {onResetPositions && (
            <ActionItem
              icon={<RefreshCw size={20} />}
              label="Recolocar en su sitio"
              hint={`Vuelve a las posiciones del ${current}`}
              onClick={onResetPositions}
            />
          )}
          <ActionItem
            icon={<Save size={20} />}
            label="Guardar como sistema"
            hint="Guarda la colocación actual con un nombre"
            onClick={onSaveAsSystem}
          />
        </ActionList>
      </div>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Nombre, rival, fecha y notas
// ---------------------------------------------------------------------------
export interface DetailsValue {
  name: string
  opponent: string
  matchDate: string
  notes: string
}

export function DetailsSheet({
  open,
  onClose,
  value,
  onSave,
}: {
  open: boolean
  onClose: () => void
  value: DetailsValue
  onSave: (value: DetailsValue) => void
}) {
  const [draft, setDraft] = useState(value)
  useEffect(() => {
    if (open) setDraft(value)
    // Solo al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const set = (patch: Partial<DetailsValue>) => setDraft((d) => ({ ...d, ...patch }))
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Detalles"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="details-form" disabled={!draft.name.trim()}>
            Guardar
          </Button>
        </>
      }
    >
      <form
        id="details-form"
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          onSave(draft)
        }}
      >
        <TextField
          label="Nombre de la alineación"
          value={draft.name}
          maxLength={LIMITS.lineupName}
          onChange={(e) => set({ name: e.target.value })}
          required
        />
        <div className="form__row">
          <TextField
            label="Rival"
            value={draft.opponent}
            maxLength={LIMITS.opponent}
            placeholder="Opcional"
            onChange={(e) => set({ opponent: e.target.value })}
          />
          <TextField label="Fecha" type="date" value={draft.matchDate} onChange={(e) => set({ matchDate: e.target.value })} />
        </div>
        <TextArea
          label="Notas"
          value={draft.notes}
          maxLength={LIMITS.lineupNotes}
          rows={5}
          placeholder="Instrucciones, balón parado, marcajes…"
          hint={`${draft.notes.length}/${LIMITS.lineupNotes}`}
          onChange={(e) => set({ notes: e.target.value })}
        />
      </form>
    </Sheet>
  )
}

// ---------------------------------------------------------------------------
// Exportar imagen
// ---------------------------------------------------------------------------
export function ExportSheet({
  open,
  onClose,
  render,
  filename,
}: {
  open: boolean
  onClose: () => void
  render: () => Promise<Blob>
  filename: string
}) {
  const [blob, setBlob] = useState<Blob | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setBlob(null)
    setError(false)
    render()
      .then((b) => {
        if (cancelled) return
        setBlob(b)
        setUrl(URL.createObjectURL(b))
      })
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
    // Se genera al abrir
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const file = blob ? new File([blob], filename, { type: 'image/png' }) : null
  const canShare = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })

  const share = async () => {
    if (!file) return
    try {
      await navigator.share({ files: [file], title: filename })
    } catch {
      // El usuario canceló el menú de compartir
    }
  }
  const download = () => {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Compartir alineación"
      subtitle="Imagen lista para WhatsApp o redes"
      footer={
        <>
          <Button variant={canShare ? 'secondary' : 'primary'} icon={<Download size={18} />} onClick={download} disabled={!blob}>
            Descargar
          </Button>
          {canShare && (
            <Button variant="primary" icon={<Share2 size={18} />} onClick={share}>
              Compartir
            </Button>
          )}
        </>
      }
    >
      <div className="export-preview">
        {error && <p className="sheet__text">No se pudo crear la imagen. Inténtalo de nuevo.</p>}
        {!error && !url && <Spinner label="Creando imagen" />}
        {url && <img src={url} alt="Vista previa de la alineación" />}
      </div>
    </Sheet>
  )
}

export { MenuSheet } from './MenuSheet'
