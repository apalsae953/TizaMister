import { ArrowLeft, LayoutGrid, Redo2, Trash2, Undo2 } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { createSystem, deleteSystem, updateSystem, useCustomSystems } from '../../data/systems'
import { defaultPreset, findPreset, groupSystems, presetsFor } from '../../domain/formations'
import { LIMITS } from '../../domain/limits'
import { applySystem, lineupFromSystem, moveSlot, setSlotLabel } from '../../domain/lineupOps'
import { isModality, MODALITIES } from '../../domain/modalities'
import type { LineupState, Modality, PitchView, SystemDef } from '../../domain/types'
import { haptic } from '../../lib/device'
import { Button, IconButton } from '../../ui/Button'
import { EmptyState, Eyebrow, FullScreenLoader } from '../../ui/bits'
import { Sheet } from '../../ui/Sheet'
import { useUi } from '../../ui/UiProvider'
import { SystemGrid } from '../editor/EditorSheets'
import { useBoardDrag, type DragSource, type DropTarget } from '../editor/useBoardDrag'
import { useHistory } from '../editor/useHistory'
import { Pitch } from '../pitch/Pitch'
import { Token } from '../pitch/Token'

const LABELS = ['POR', 'LI', 'DFC', 'LD', 'CAI', 'CAD', 'MCD', 'MC', 'MCO', 'MI', 'MD', 'EI', 'DC', 'ED', 'SD', 'CIE', 'ALA', 'PIV']

/** Carga el sistema (nuevo o existente) y monta el editor */
export function SystemEditorPage() {
  const { teamId = '', systemId = '' } = useParams()
  const [params] = useSearchParams()
  const user = useUser()
  const custom = useCustomSystems(user.uid)
  const isNew = systemId === 'nuevo'

  if (!isNew && custom.loading) return <FullScreenLoader />
  const existing = custom.items.find((s) => s.id === systemId)
  if (!isNew && !existing) {
    return (
      <div className="page page--center">
        <EmptyState title="Este sistema ya no existe">Puede que lo hayas borrado desde otro dispositivo.</EmptyState>
      </div>
    )
  }

  const modalityParam = params.get('modalidad')
  const modality: Modality = existing?.modality ?? (isModality(modalityParam) ? modalityParam : 'f11')
  const baseName = params.get('base')
  const base = existing ?? (baseName ? findPreset(modality, baseName) : undefined) ?? defaultPreset(modality)

  return (
    <SystemBoard
      key={systemId}
      uid={user.uid}
      teamId={teamId}
      existing={existing ?? null}
      modality={modality}
      initialName={existing?.name ?? (baseName ? `${baseName} (mío)` : '')}
      base={base}
      custom={custom.items}
    />
  )
}

interface BoardProps {
  uid: string
  teamId: string
  existing: SystemDef | null
  modality: Modality
  initialName: string
  base: SystemDef
  custom: SystemDef[]
}

function SystemBoard({ uid, teamId, existing, modality, initialName, base, custom }: BoardProps) {
  const navigate = useNavigate()
  const ui = useUi()
  const history = useHistory<LineupState>(lineupFromSystem(base.slots))
  const { update } = history
  const state = history.present
  const [name, setName] = useState(initialName)
  const [view, setView] = useState<PitchView>('full')
  const [labelSlot, setLabelSlot] = useState<string | null>(null)
  const [labelOpen, setLabelOpen] = useState(false)
  const [baseOpen, setBaseOpen] = useState(false)
  const pitchRef = useRef<HTMLDivElement>(null)
  const back = `/equipo/${teamId}/sistemas`

  const apply = useCallback((op: (s: LineupState) => LineupState) => update((s) => op(s)), [update])

  const onTap = (source: DragSource) => {
    if (source.kind !== 'slot') return
    setLabelSlot(source.slotId)
    setLabelOpen(true)
  }
  const onDrop = (source: DragSource, target: DropTarget) => {
    if (source.kind !== 'slot' || !target || target.kind === 'bench') return
    if (target.kind === 'pitch') apply((s) => moveSlot(s, source.slotId, target.x, target.y))
    haptic(10)
  }
  // Aquí no hay jugadores que cambiar: soltar siempre mueve la posición
  const drag = useBoardDrag({ pitchRef, onTap, onDrop, swaps: false })

  const others = useMemo(() => custom.filter((s) => s.modality === modality && s.id !== existing?.id), [custom, modality, existing])

  const save = () => {
    const clean = name.trim()
    if (!clean) {
      ui.toast('Ponle un nombre al sistema', { tone: 'error' })
      return
    }
    const input = { name: clean, modality, slots: state.slots.map(({ x, y, label }) => ({ x, y, label })) }
    if (existing) updateSystem(uid, existing.id, input)
    else createSystem(uid, input)
    ui.toast('Sistema guardado', { tone: 'success' })
    navigate(back)
  }

  const remove = async () => {
    if (!existing) return
    const ok = await ui.confirm({
      title: `¿Eliminar “${existing.name}”?`,
      message: 'Las alineaciones que lo usan no cambian.',
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (!ok) return
    deleteSystem(uid, existing.id)
    navigate(back, { replace: true })
  }

  const currentLabel = state.slots.find((s) => s.id === labelSlot)?.label

  return (
    <div className="editor editor--system">
      <header className="editor__bar">
        <IconButton label="Volver" onClick={() => navigate(back)}>
          <ArrowLeft size={22} />
        </IconButton>
        <div className="editor__title editor__title--input">
          <input
            className="title-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nombre del sistema"
            maxLength={LIMITS.systemName}
            aria-label="Nombre del sistema"
          />
          <span className="editor__sub">{MODALITIES[modality].label} · arrastra las posiciones</span>
        </div>
        <IconButton label="Deshacer" onClick={history.undo} disabled={!history.canUndo}>
          <Undo2 size={20} />
        </IconButton>
        <IconButton label="Rehacer" onClick={history.redo} disabled={!history.canRedo}>
          <Redo2 size={20} />
        </IconButton>
        <Button variant="primary" size="sm" onClick={save}>
          Guardar
        </Button>
      </header>

      <main className="editor__stage">
        <div className={`editor__pitch-wrap editor__pitch-wrap--${view}`}>
          <Pitch ref={pitchRef} view={view} data-drop="pitch">
            {state.slots.map((slot) => (
              <Token
                key={slot.id}
                slot={slot}
                player={null}
                shirt=""
                ink=""
                bare
                state={drag.dragging?.kind === 'slot' && drag.dragging.slotId === slot.id ? 'dragging' : 'idle'}
                onPointerDown={(e) => drag.begin(e, { kind: 'slot', slotId: slot.id })}
                onActivate={() => onTap({ kind: 'slot', slotId: slot.id })}
                onNudge={(dx, dy) => apply((s) => moveSlot(s, slot.id, slot.x + dx, slot.y + dy))}
              />
            ))}
          </Pitch>
        </div>
      </main>

      <nav className="editor__tools" aria-label="Herramientas">
        <button type="button" className="tool" onClick={() => setBaseOpen(true)}>
          <LayoutGrid size={20} />
          <span className="tool__label">Partir de…</span>
        </button>
        <button type="button" className="tool" onClick={() => setView((v) => (v === 'full' ? 'half' : 'full'))}>
          <LayoutGrid size={20} />
          <span className="tool__label">{view === 'full' ? 'Campo entero' : 'Medio campo'}</span>
        </button>
        {existing && (
          <button type="button" className="tool tool--danger" onClick={remove}>
            <Trash2 size={20} />
            <span className="tool__label">Eliminar</span>
          </button>
        )}
      </nav>

      {drag.dragging && (
        <div ref={drag.ghostRef} className="ghost" aria-hidden="true">
          <span className="token__disc token__disc--empty">
            <span className="token__role">
              {state.slots.find((s) => drag.dragging?.kind === 'slot' && s.id === drag.dragging.slotId)?.label}
            </span>
          </span>
        </div>
      )}

      <Sheet open={labelOpen} onClose={() => setLabelOpen(false)} title="Posición" subtitle="¿Qué demarcación es este puesto?" size="sm">
        <div className="chips chips--dense" role="radiogroup" aria-label="Demarcación">
          {LABELS.map((label) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={label === currentLabel}
              className="chip"
              onClick={() => {
                if (labelSlot) apply((s) => setSlotLabel(s, labelSlot, label))
                setLabelOpen(false)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </Sheet>

      <Sheet open={baseOpen} onClose={() => setBaseOpen(false)} title="Partir de otro sistema" size="lg">
        {others.length > 0 && (
          <div className="sheet__section">
            <Eyebrow>Mis sistemas</Eyebrow>
            <SystemGrid
              systems={others}
              onPick={(system) => {
                apply((s) => applySystem(s, system.slots))
                setBaseOpen(false)
              }}
            />
          </div>
        )}
        {groupSystems(presetsFor(modality)).map((g) => (
          <div key={g.group} className="sheet__section">
            <Eyebrow>{g.group}</Eyebrow>
            <SystemGrid
              systems={g.items}
              onPick={(system) => {
                apply((s) => applySystem(s, system.slots))
                setBaseOpen(false)
              }}
            />
          </div>
        ))}
      </Sheet>
    </div>
  )
}
