import {
  ArrowDown,
  Copy,
  Eraser,
  FileText,
  LayoutGrid,
  Menu,
  MoreHorizontal,
  Plus,
  Redo2,
  Save,
  Share2,
  Star,
  Trash2,
  Undo2,
  UserPlus,
  X,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { createLineup, deleteLineup, duplicateLineup, emptyLineupInput, updateLineup, useLineup } from '../../data/lineups'
import { createPlayer, updatePlayer, usePlayers } from '../../data/players'
import { createSystem, useCustomSystems } from '../../data/systems'
import { updateTeam, useTeam, type TeamInput } from '../../data/teams'
import { autofill } from '../../domain/autofill'
import {
  addRival,
  freeSpot,
  mirror,
  moveRival,
  nextNumber,
  pickPlayerFor,
  removeRival,
  setRivalNumber,
} from '../../domain/board'
import { defaultPreset, findPreset } from '../../domain/formations'
import { LIMITS } from '../../domain/limits'
import {
  addToBench,
  applySystem,
  assignPlayer,
  benchToPitch,
  clearPitch,
  dragSlot,
  lineupFromSystem,
  locatePlayer,
  removeFromLineup,
  removeSlot,
  sanitize,
  setCaptain,
  setSlotLabel,
  slotToBench,
  swapSlots,
} from '../../domain/lineupOps'
import { MODALITIES } from '../../domain/modalities'
import { groupForLabel } from '../../domain/positions'
import type { Lineup, LineupState, PitchView, Player, Rival, Slot, SystemDef, Team } from '../../domain/types'
import { zoneLabel } from '../../domain/zones'
import { inkFor } from '../../lib/color'
import { haptic, useMediaQuery, useOnline } from '../../lib/device'
import { formatMatchDate, initials, playerLabel, shortName, slugify } from '../../lib/format'
import { STORAGE_KEYS, writeLocal } from '../../lib/storage'
import { IconButton } from '../../ui/Button'
import { EmptyState, FullScreenLoader } from '../../ui/bits'
import { useUi } from '../../ui/UiProvider'
import { UpgradeSheet } from '../auth/GuestUpgrade'
import { Pitch } from '../pitch/Pitch'
import { MiniDisc, RivalToken, Token, type TokenState } from '../pitch/Token'
import { RivalSheet, SideSheet } from './BoardSheets'
import {
  DetailsSheet,
  ExportSheet,
  MenuSheet,
  PlayerPickerSheet,
  SlotSheet,
  SquadSheet,
  SystemSheet,
  type DetailsValue,
} from './EditorSheets'
import { renderLineupImage } from './exportImage'
import { useBoardDrag, type DragSource, type DropTarget } from './useBoardDrag'
import { useHistory } from './useHistory'

/** Lo que entra en deshacer/rehacer: fichas, banquillo, sistema y rival */
interface EditorDoc extends LineupState {
  systemName: string
  rivals: Rival[]
}

interface Meta extends DetailsValue {
  view: PitchView
  favorite: boolean
  rivalColor: string
}

type Side = 'mine' | 'rival'

type SheetState =
  | { kind: 'slot'; slotId: string }
  | { kind: 'picker'; slotId: string }
  | { kind: 'rival' }
  | { kind: 'side'; side: Side }
  | { kind: 'squad' }
  | { kind: 'system' }
  | { kind: 'details' }
  | { kind: 'menu' }
  | { kind: 'export' }
  | { kind: 'upgrade' }
  | null

/** Selección por toques: elegir jugador y luego tocar dónde va */
type Selection = { kind: 'player'; playerId: string } | { kind: 'swap'; slotId: string } | null

type SaveState = 'saved' | 'saving' | 'offline'

/** Pantalla del editor: carga los datos y monta el tablero */
export function LineupEditorPage() {
  const { teamId = '', lineupId = '' } = useParams()
  const user = useUser()
  const team = useTeam(user.uid, teamId)
  const players = usePlayers(user.uid, teamId)
  const lineup = useLineup(user.uid, teamId, lineupId)
  // Copia de trabajo: se toma una vez al abrir; a partir de ahí manda el editor.
  // Si se pasa a otra alineación (duplicar, nueva...) se toma la de esa otra:
  // la pantalla se reutiliza y no puede quedarse con la anterior.
  const [taken, setTaken] = useState<Lineup | null>(null)
  const initial = taken?.id === lineupId ? taken : null

  useEffect(() => {
    if (!initial && lineup.data?.id === lineupId) setTaken(lineup.data)
  }, [lineup.data, initial, lineupId])

  if (!initial && (lineup.missing || lineup.error)) {
    return (
      <div className="page page--center">
        <EmptyState
          title="No encontramos esta alineación"
          action={
            <Link className="btn btn--primary btn--md" to={`/equipo/${teamId}`}>
              Volver a mis alineaciones
            </Link>
          }
        >
          Puede que se haya borrado desde otro dispositivo.
        </EmptyState>
      </div>
    )
  }
  if (!initial || !team.data) return <FullScreenLoader />

  return (
    <EditorBoard
      key={lineupId}
      uid={user.uid}
      isGuest={user.isAnonymous}
      team={team.data}
      players={players}
      initial={initial}
    />
  )
}

interface BoardProps {
  uid: string
  isGuest: boolean
  team: Team
  players: ReturnType<typeof usePlayers>
  initial: Lineup
}

function EditorBoard({ uid, isGuest, team, players, initial }: BoardProps) {
  const navigate = useNavigate()
  const ui = useUi()
  const online = useOnline()
  const wide = useMediaQuery('(min-width: 960px)')
  const customSystems = useCustomSystems(uid)
  /** Fichas de cada equipo que caben en el campo (11 en fútbol 11) */
  const cap = MODALITIES[initial.modality].players

  const history = useHistory<EditorDoc>({
    slots: initial.slots,
    bench: initial.bench,
    captainId: initial.captainId,
    systemName: initial.systemName,
    rivals: initial.rivals,
  })
  const doc = history.present
  // Las funciones del historial son estables entre renders
  const { update: historyUpdate, replace: historyReplace, undo, redo } = history
  const [meta, setMeta] = useState<Meta>({
    name: initial.name,
    opponent: initial.opponent,
    matchDate: initial.matchDate,
    notes: initial.notes,
    view: initial.view,
    favorite: initial.favorite,
    rivalColor: initial.rivalColor,
  })
  const [sheet, setSheet] = useState<SheetState>(null)
  const [lastSlotId, setLastSlotId] = useState<string | null>(null)
  const [lastRivalId, setLastRivalId] = useState<string | null>(null)
  const [lastSide, setLastSide] = useState<Side>('mine')
  const [selection, setSelection] = useState<Selection>(null)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const pitchRef = useRef<HTMLDivElement>(null)

  // Al volver a abrir la app se entra directamente en esta pizarra
  useEffect(() => {
    writeLocal(STORAGE_KEYS.lastTeam, team.id)
    writeLocal(STORAGE_KEYS.lastLineup, initial.id)
  }, [team.id, initial.id])

  // Animación de "deslizar fichas" al cambiar de sistema, rellenar o deshacer
  const [morph, setMorph] = useState(false)
  const morphTimer = useRef<number | undefined>(undefined)
  const animateNext = useCallback(() => {
    setMorph(true)
    window.clearTimeout(morphTimer.current)
    morphTimer.current = window.setTimeout(() => setMorph(false), 520)
  }, [])
  const undoAnimated = useCallback(() => {
    animateNext()
    undo()
  }, [animateNext, undo])
  const redoAnimated = useCallback(() => {
    animateNext()
    redo()
  }, [animateNext, redo])

  const playerMap = useMemo(() => new Map(players.items.map((p) => [p.id, p])), [players.items])

  /** Aplica una operación del dominio como paso deshacible */
  const apply = useCallback(
    (op: (state: EditorDoc) => LineupState | null) =>
      historyUpdate((d) => {
        const next = op(d)
        if (!next || next === d) return d
        return { ...d, ...next }
      }),
    [historyUpdate],
  )
  const applyRivals = useCallback(
    (op: (rivals: Rival[]) => Rival[] | null) =>
      historyUpdate((d) => {
        const next = op(d.rivals)
        return next ? { ...d, rivals: next } : d
      }),
    [historyUpdate],
  )

  // Jugadores recién creados desde la pizarra que aún no han llegado en la
  // lista de la base de datos (con su dorsal y cuándo se crearon)
  const pendingPlayers = useRef(new Map<string, { number: number | null; at: number }>())

  // ---- Limpieza: quita jugadores borrados (solo con datos confirmados) ----
  useEffect(() => {
    if (players.loading || players.fromCache || players.error) return
    const ids = new Set(players.items.map((p) => p.id))
    // Los recién creados cuentan como válidos aunque aún no estén en la lista
    // (si no, su ficha se borraría nada más ponerla)
    for (const [id, pending] of pendingPlayers.current) {
      if (ids.has(id) || Date.now() - pending.at > 15000) pendingPlayers.current.delete(id)
      else ids.add(id)
    }
    historyReplace((d) => {
      const clean = sanitize(d, ids)
      return clean === d ? d : { ...d, ...clean }
    })
  }, [players.items, players.loading, players.fromCache, players.error, historyReplace])

  // ---- Guardado automático ----
  const latest = useRef({ doc, meta })
  latest.current = { doc, meta }
  const dirty = useRef(false)
  const timer = useRef<number | undefined>(undefined)
  const seq = useRef(0)
  const firstRun = useRef(true)

  const save = useCallback(() => {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    const mySeq = ++seq.current
    setSaveState(navigator.onLine ? 'saving' : 'offline')
    void updateLineup(uid, team.id, initial.id, { ...latest.current.doc, ...latest.current.meta }).then(() => {
      if (seq.current === mySeq) setSaveState('saved')
    })
  }, [uid, team.id, initial.id])

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false
      return
    }
    dirty.current = true
    setSaveState(navigator.onLine ? 'saving' : 'offline')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(save, 600)
  }, [doc, meta, save])

  // Guarda al salir de la app o cerrar la pestaña
  useEffect(() => {
    const onHide = () => document.visibilityState === 'hidden' && save()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', save)
      save()
    }
  }, [save])

  // ---- Atajos de teclado (escritorio) ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.classList.contains('has-sheet')) return
      const target = e.target as HTMLElement
      if (target.closest('input, textarea')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redoAnimated()
        else undoAnimated()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redoAnimated()
      } else if (e.key === 'Escape') {
        setSelection(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undoAnimated, redoAnimated])

  // ---- Fichas nuevas ----
  const fullMessage = `Ya hay ${cap} en el campo: suéltalo encima de un jugador para hacer el cambio`
  const canPlace = (state: LineupState) => state.slots.some((s) => !s.playerId) || state.slots.length < cap

  /**
   * Jugador para una ficha nueva de tu equipo: alguien de la plantilla que no
   * esté en esta alineación o, si no queda nadie, uno nuevo con el primer
   * dorsal libre (el nombre se pone después, tocando la ficha).
   */
  const playerForNew = (x: number, y: number): string => {
    const group = groupForLabel(zoneLabel(x, y))
    const existing = pickPlayerFor(players.items, doc, group)
    if (existing) return existing.id
    const pending = [...pendingPlayers.current.values()].map((p) => p.number)
    const number = nextNumber([...players.items.map((p) => p.number), ...pending], group === 'POR')
    const id = createPlayer(uid, team.id, {
      name: '',
      number,
      position: group,
      role: '',
      status: 'ok',
      foot: null,
      notes: '',
    })
    pendingPlayers.current.set(id, { number, at: Date.now() })
    return id
  }

  const addMineAt = (x: number, y: number): boolean => {
    if (!canPlace(doc)) {
      ui.toast(fullMessage)
      return false
    }
    const playerId = playerForNew(x, y)
    apply((s) => benchToPitch(s, playerId, x, y, cap))
    return true
  }

  const addRivalAt = (x: number, y: number): boolean => {
    if (doc.rivals.length >= cap) {
      ui.toast(`El rival ya tiene ${cap} en el campo`)
      return false
    }
    applyRivals((r) => addRival(r, x, y, cap))
    return true
  }

  /** "Añadir uno al campo" desde la hoja (para quien no quiera arrastrar) */
  const addFromSheet = (side: Side) => {
    const base = (currentSystem ?? defaultPreset(initial.modality)).slots
    let added: boolean
    if (side === 'mine') {
      const placeholder = doc.slots.find((s) => !s.playerId)
      const spot = placeholder ?? freeSpot(doc.slots, base)
      added = addMineAt(spot.x, spot.y)
    } else {
      const spot = freeSpot(doc.rivals, mirror(base))
      added = addRivalAt(spot.x, spot.y)
    }
    if (added) haptic(10)
  }

  // ---- Arrastrar y tocar ----
  const handleTap = (source: DragSource) => {
    if (source.kind === 'new') {
      setLastSide(source.side)
      setSheet({ kind: 'side', side: source.side })
      return
    }
    if (source.kind === 'rival') {
      setLastRivalId(source.rivalId)
      setSheet({ kind: 'rival' })
      return
    }
    if (source.kind === 'slot') {
      const slot = doc.slots.find((s) => s.id === source.slotId)
      if (!slot) return
      if (selection?.kind === 'player') {
        apply((s) => assignPlayer(s, selection.playerId, slot.id))
        setSelection(null)
        haptic(10)
        return
      }
      if (selection?.kind === 'swap') {
        if (selection.slotId !== slot.id) apply((s) => swapSlots(s, selection.slotId, slot.id))
        setSelection(null)
        haptic(10)
        return
      }
      setLastSlotId(slot.id)
      setSheet(slot.playerId ? { kind: 'slot', slotId: slot.id } : { kind: 'picker', slotId: slot.id })
      return
    }
    setSelection((sel) =>
      sel?.kind === 'player' && sel.playerId === source.playerId ? null : { kind: 'player', playerId: source.playerId },
    )
  }

  const handleDrop = (source: DragSource, target: DropTarget) => {
    if (!target) return
    switch (source.kind) {
      case 'new': {
        if (source.side === 'rival') {
          if (target.kind !== 'pitch' || !addRivalAt(target.x, target.y)) return
        } else if (target.kind === 'slot') {
          const slot = doc.slots.find((s) => s.id === target.slotId)
          if (!slot) return
          const playerId = playerForNew(slot.x, slot.y)
          apply((s) => assignPlayer(s, playerId, slot.id))
        } else if (target.kind === 'pitch') {
          if (!addMineAt(target.x, target.y)) return
        } else if (target.kind === 'bench') {
          if (doc.bench.length >= LIMITS.bench) return
          const playerId = playerForNew(50, 50)
          apply((s) => addToBench(s, playerId))
        } else return
        break
      }
      case 'rival': {
        if (target.kind === 'pitch') applyRivals((r) => moveRival(r, source.rivalId, target.x, target.y))
        else if (target.kind === 'trash') applyRivals((r) => removeRival(r, source.rivalId))
        else return
        break
      }
      case 'slot': {
        const slot = doc.slots.find((s) => s.id === source.slotId)
        if (!slot) return
        if (target.kind === 'slot') {
          if (slot.playerId) apply((s) => swapSlots(s, source.slotId, target.slotId))
        } else if (target.kind === 'bench') {
          if (slot.playerId) apply((s) => slotToBench(s, source.slotId))
        } else if (target.kind === 'trash') {
          apply((s) => removeSlot(s, source.slotId))
        } else {
          apply((s) => dragSlot(s, source.slotId, target.x, target.y))
        }
        break
      }
      case 'player': {
        const { playerId } = source
        if (target.kind === 'slot') {
          apply((s) => assignPlayer(s, playerId, target.slotId))
        } else if (target.kind === 'pitch') {
          if (!benchToPitch(doc, playerId, target.x, target.y, cap)) {
            ui.toast(fullMessage)
            return
          }
          apply((s) => benchToPitch(s, playerId, target.x, target.y, cap))
        } else if (target.kind === 'bench') {
          apply((s) => addToBench(s, playerId))
        } else if (target.kind === 'trash') {
          apply((s) => removeFromLineup(s, playerId))
        }
        break
      }
    }
    setSelection(null)
    haptic(12)
  }

  /**
   * Lo que se ve encima de la ficha mientras se arrastra: la posición en la
   * que va a quedar ("LD", "MC"...), "Cambio" si está encima de un compañero
   * o "Campo completo" si ya no caben más.
   */
  const describeDrag = (source: DragSource, target: DropTarget): string | null => {
    if (!target || source.kind === 'rival' || (source.kind === 'new' && source.side === 'rival')) return null
    if (target.kind === 'slot') {
      const other = doc.slots.find((s) => s.id === target.slotId)
      if (!other) return null
      if (source.kind === 'slot' && !doc.slots.find((s) => s.id === source.slotId)?.playerId) return null
      return other.playerId ? 'Cambio' : other.label
    }
    if (target.kind === 'bench') return source.kind === 'player' ? null : 'Banquillo'
    if (target.kind !== 'pitch') return null
    if (source.kind === 'slot') {
      return dragSlot(doc, source.slotId, target.x, target.y).slots.find((s) => s.id === source.slotId)?.label ?? null
    }
    const playerId = source.kind === 'player' ? source.playerId : '__nueva__'
    const placed = benchToPitch(doc, playerId, target.x, target.y, cap)
    if (!placed) return 'Campo completo'
    return placed.slots.find((s) => s.playerId === playerId)?.label ?? null
  }

  const drag = useBoardDrag({ pitchRef, onTap: handleTap, onDrop: handleDrop, describe: describeDrag })

  // Tocar el césped con un jugador seleccionado lo mete donde se toca
  const onPitchClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('.token')) return
    if (selection?.kind === 'swap') {
      setSelection(null)
      return
    }
    if (selection?.kind !== 'player' || !pitchRef.current) return
    const rect = pitchRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100
    if (!benchToPitch(doc, selection.playerId, x, y, cap)) {
      ui.toast(`Ya hay ${cap} en el campo: toca a un jugador del campo para hacer el cambio`)
      return
    }
    apply((s) => benchToPitch(s, selection.playerId, x, y, cap))
    setSelection(null)
    haptic(10)
  }

  // ---- Datos derivados ----
  const benchPlayers = doc.bench.map((id) => playerMap.get(id)).filter((p): p is Player => !!p)
  const outPlayers = players.items.filter((p) => locatePlayer(doc, p.id).where === 'out')
  const sheetSlot = doc.slots.find((s) => s.id === lastSlotId) ?? null
  const sheetPlayer = sheetSlot?.playerId ? (playerMap.get(sheetSlot.playerId) ?? null) : null
  const sheetRival = doc.rivals.find((r) => r.id === lastRivalId) ?? null
  const currentSystem: SystemDef | undefined =
    findPreset(initial.modality, doc.systemName) ??
    customSystems.items.find((s) => s.name === doc.systemName && s.modality === initial.modality)
  const selectedPlayer = selection?.kind === 'player' ? playerMap.get(selection.playerId) : undefined
  const swapSlot = selection?.kind === 'swap' ? doc.slots.find((s) => s.id === selection.slotId) : undefined
  const rivalInk = inkFor(meta.rivalColor)
  const rivalName = meta.opponent.trim() || 'Rival'
  const boardEmpty = doc.slots.length === 0 && doc.rivals.length === 0

  const colorsFor = (slot: Slot) =>
    slot.label === 'POR' ? { shirt: team.gkColor, ink: '#111111' } : { shirt: team.shirtColor, ink: team.numberColor }

  const tokenState = (slot: Slot): TokenState => {
    if (drag.dragging?.kind === 'slot' && drag.dragging.slotId === slot.id) return 'dragging'
    if (drag.hoverKey === `slot:${slot.id}`) return 'target'
    if (selection?.kind === 'swap' && selection.slotId === slot.id) return 'selected'
    return 'idle'
  }

  const closeSheet = () => setSheet(null)

  const teamInput: TeamInput = {
    name: team.name,
    modality: team.modality,
    shirtColor: team.shirtColor,
    numberColor: team.numberColor,
    gkColor: team.gkColor,
  }

  // ---- Acciones de menú ----
  const saveAsSystem = async () => {
    setSheet(null)
    if (doc.slots.length < 4) {
      ui.toast('Coloca al menos 4 fichas de tu equipo para guardarlo como sistema')
      return
    }
    const name = await ui.prompt({
      title: 'Guardar como sistema',
      label: 'Nombre del sistema',
      placeholder: 'Ej.: 4-3-3 presión alta',
      maxLength: LIMITS.systemName,
      confirmLabel: 'Guardar sistema',
    })
    if (!name) return
    createSystem(uid, {
      name,
      modality: initial.modality,
      slots: doc.slots.map(({ x, y, label }) => ({ x, y, label })),
    })
    history.update((d) => ({ ...d, systemName: name.slice(0, LIMITS.systemName) }))
    ui.toast(`Sistema “${name}” guardado`, { tone: 'success' })
  }

  const runAutofill = async () => {
    const hasPlayers = doc.slots.some((s) => s.playerId) || doc.bench.length > 0
    if (hasPlayers) {
      const ok = await ui.confirm({
        title: '¿Rellenar automáticamente?',
        message: 'Se colocará a cada jugador disponible en su línea. Puedes deshacerlo después.',
        confirmLabel: 'Rellenar',
      })
      if (!ok) return
    }
    // Con el campo vacío, se usa el sistema elegido (o el habitual)
    const skeleton =
      doc.slots.length > 0 ? doc.slots : lineupFromSystem((currentSystem ?? defaultPreset(initial.modality)).slots).slots
    animateNext()
    apply((s) => ({ ...autofill(skeleton, players.items), captainId: s.captainId }))
    ui.toast('Alineación rellenada', { action: { label: 'Deshacer', onClick: undoAnimated } })
  }

  const clearBoard = () => {
    setSheet(null)
    if (boardEmpty) return
    animateNext()
    historyUpdate((d) => ({ ...d, slots: [], rivals: [], captainId: null }))
    ui.toast('Campo limpio', { action: { label: 'Deshacer', onClick: undoAnimated } })
  }

  const newBoard = () => {
    setSheet(null)
    save()
    const id = createLineup(uid, team.id, emptyLineupInput(team.modality, 'Nueva alineación'))
    navigate(`/equipo/${team.id}/alineacion/${id}`)
  }

  const removeLineup = async () => {
    const ok = await ui.confirm({
      title: '¿Eliminar esta alineación?',
      message: `“${meta.name}” se borrará en todos tus dispositivos.`,
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (!ok) return
    dirty.current = false
    deleteLineup(uid, team.id, initial.id)
    navigate(`/equipo/${team.id}`, { replace: true })
  }

  const duplicate = () => {
    save()
    const id = duplicateLineup(uid, team.id, { ...initial, ...doc, ...meta })
    ui.toast('Copia creada')
    navigate(`/equipo/${team.id}/alineacion/${id}`)
  }

  const subtitle = [doc.systemName || 'Libre', meta.opponent && `vs ${meta.opponent}`, formatMatchDate(meta.matchDate)]
    .filter(Boolean)
    .join(' · ')

  // ---- Ficha fantasma (la que sigue al dedo) ----
  const ghostSource = drag.dragging
  const ghostPlayer =
    ghostSource?.kind === 'player'
      ? playerMap.get(ghostSource.playerId)
      : ghostSource?.kind === 'slot'
        ? playerMap.get(doc.slots.find((s) => s.id === ghostSource.slotId)?.playerId ?? '')
        : undefined
  const ghostSlot = ghostSource?.kind === 'slot' ? doc.slots.find((s) => s.id === ghostSource.slotId) : undefined
  const ghostRival = ghostSource?.kind === 'rival' ? doc.rivals.find((r) => r.id === ghostSource.rivalId) : undefined
  const ghostColors =
    ghostSource?.kind === 'rival' || (ghostSource?.kind === 'new' && ghostSource.side === 'rival')
      ? { shirt: meta.rivalColor, ink: rivalInk }
      : ghostSlot?.label === 'POR' || (!ghostSlot && ghostPlayer?.position === 'POR')
        ? { shirt: team.gkColor, ink: '#111111' }
        : { shirt: team.shirtColor, ink: team.numberColor }

  let ghost: ReactNode = null
  if (ghostSource?.kind === 'new') {
    ghost = (
      <span className="token__disc" style={{ background: ghostColors.shirt, color: ghostColors.ink }}>
        <Plus size={22} strokeWidth={3} />
      </span>
    )
  } else if (ghostRival) {
    ghost = (
      <span className="token__disc" style={{ background: ghostColors.shirt, color: ghostColors.ink }}>
        <span className="token__num">{ghostRival.number ?? ''}</span>
      </span>
    )
  } else if (ghostPlayer) {
    ghost = (
      <>
        <span className="token__disc" style={{ background: ghostColors.shirt, color: ghostColors.ink }}>
          <span className="token__num">{ghostPlayer.number ?? initials(ghostPlayer.name)}</span>
        </span>
        {ghostPlayer.name.trim() && <span className="token__name">{shortName(ghostPlayer.name)}</span>}
      </>
    )
  } else if (ghostSlot) {
    ghost = (
      <span className="token__disc token__disc--empty">
        <span className="token__role">{ghostSlot.label}</span>
      </span>
    )
  }

  // Mientras se arrastra algo del campo, la barra de abajo sirve para quitarlo
  const trashing =
    !!drag.dragging &&
    (drag.dragging.kind === 'slot' ||
      drag.dragging.kind === 'rival' ||
      (drag.dragging.kind === 'player' && drag.dragging.from === 'bench'))
  const benchReady =
    !!drag.dragging &&
    (drag.dragging.kind === 'slot' ||
      drag.dragging.kind === 'player' ||
      (drag.dragging.kind === 'new' && drag.dragging.side === 'mine'))

  return (
    <div className={`editor${wide ? ' editor--wide' : ''}`}>
      <header className="editor__bar">
        <IconButton label="Mis alineaciones, plantilla y ajustes" onClick={() => navigate(`/equipo/${team.id}`)}>
          <Menu size={22} />
        </IconButton>
        <button type="button" className="editor__title" onClick={() => setSheet({ kind: 'details' })}>
          <span className="editor__name">{meta.name}</span>
          <span className="editor__sub">
            <span className="editor__sub-text">{subtitle}</span>
            <SaveBadge state={saveState} online={online} />
          </span>
        </button>
        <IconButton label="Deshacer" onClick={undoAnimated} disabled={!history.canUndo}>
          <Undo2 size={20} />
        </IconButton>
        <IconButton label="Rehacer" onClick={redoAnimated} disabled={!history.canRedo}>
          <Redo2 size={20} />
        </IconButton>
        <IconButton label="Más opciones" onClick={() => setSheet({ kind: 'menu' })}>
          <MoreHorizontal size={22} />
        </IconButton>
      </header>

      <main className="editor__stage">
        {(selectedPlayer || swapSlot) && (
          <div className="hint" role="status">
            <span>
              {selectedPlayer
                ? `Toca un jugador o el césped para meter a ${shortName(playerLabel(selectedPlayer), 16)}`
                : 'Toca al compañero para intercambiarlos'}
            </span>
            {selectedPlayer && locatePlayer(doc, selectedPlayer.id).where === 'bench' && (
              <button
                type="button"
                className="hint__action"
                onClick={() => {
                  apply((s) => removeFromLineup(s, selectedPlayer.id))
                  setSelection(null)
                }}
              >
                Desconvocar
              </button>
            )}
            <IconButton label="Cancelar" onClick={() => setSelection(null)} className="hint__close">
              <X size={18} />
            </IconButton>
          </div>
        )}
        <div className={`editor__pitch-wrap editor__pitch-wrap--${meta.view}`}>
          <Pitch
            ref={pitchRef}
            view={meta.view}
            data-drop="pitch"
            onClick={onPitchClick}
            className={`${drag.hoverKey === 'pitch' ? 'is-over' : ''}${selection ? ' is-selecting' : ''}${morph ? ' pitch--morph' : ''}`}
          >
            {doc.rivals.map((rival) => (
              <RivalToken
                key={rival.id}
                rival={rival}
                shirt={meta.rivalColor}
                ink={rivalInk}
                state={drag.dragging?.kind === 'rival' && drag.dragging.rivalId === rival.id ? 'dragging' : 'idle'}
                onPointerDown={(e) => drag.begin(e, { kind: 'rival', rivalId: rival.id })}
                onActivate={() => handleTap({ kind: 'rival', rivalId: rival.id })}
                onNudge={(dx, dy) => applyRivals((r) => moveRival(r, rival.id, rival.x + dx, rival.y + dy))}
              />
            ))}
            {doc.slots.map((slot) => {
              const colors = colorsFor(slot)
              return (
                <Token
                  key={slot.id}
                  slot={slot}
                  player={slot.playerId ? (playerMap.get(slot.playerId) ?? null) : null}
                  shirt={colors.shirt}
                  ink={colors.ink}
                  captain={!!slot.playerId && slot.playerId === doc.captainId}
                  state={tokenState(slot)}
                  onPointerDown={(e) => drag.begin(e, { kind: 'slot', slotId: slot.id })}
                  onActivate={() => handleTap({ kind: 'slot', slotId: slot.id })}
                  onNudge={(dx, dy) => apply((s) => dragSlot(s, slot.id, slot.x + dx, slot.y + dy))}
                />
              )
            })}
            {boardEmpty && !drag.dragging && (
              <div className="board-hint" aria-hidden="true">
                <span>Arrastra las fichas de abajo al campo</span>
                <ArrowDown size={20} />
              </div>
            )}
          </Pitch>
        </div>
      </main>

      <section
        className={`bench${drag.hoverKey === 'bench' ? ' is-over' : ''}${benchReady ? ' is-ready' : ''}`}
        data-drop="bench"
        aria-label="Banquillo"
      >
        <div className="bench__head">
          <span className="bench__title">
            Banquillo <b>{benchPlayers.length}</b>
          </span>
          <button type="button" className="link-btn" onClick={() => setSheet({ kind: 'squad' })}>
            Convocatoria
          </button>
        </div>
        <div className="bench__list">
          {benchPlayers.map((p) => (
            <PlayerChip
              key={p.id}
              player={p}
              team={team}
              selected={selection?.kind === 'player' && selection.playerId === p.id}
              dragging={drag.dragging?.kind === 'player' && drag.dragging.playerId === p.id}
              onPointerDown={(e) => drag.begin(e, { kind: 'player', playerId: p.id, from: 'bench' }, wide ? 'any' : 'vertical')}
              onActivate={() => handleTap({ kind: 'player', playerId: p.id, from: 'bench' })}
            />
          ))}
          {benchPlayers.length === 0 && (
            <p className="bench__empty">
              {drag.dragging?.kind === 'slot' ? 'Suelta aquí para mandarlo al banquillo' : 'Arrastra aquí a tus suplentes'}
            </p>
          )}
        </div>
        {wide && (
          <div className="bench__out">
            <div className="bench__head">
              <span className="bench__title">
                No convocados <b>{outPlayers.length}</b>
              </span>
            </div>
            <div className="bench__list">
              {outPlayers.map((p) => (
                <PlayerChip
                  key={p.id}
                  player={p}
                  team={team}
                  muted
                  selected={selection?.kind === 'player' && selection.playerId === p.id}
                  dragging={drag.dragging?.kind === 'player' && drag.dragging.playerId === p.id}
                  onPointerDown={(e) => drag.begin(e, { kind: 'player', playerId: p.id, from: 'out' })}
                  onActivate={() => handleTap({ kind: 'player', playerId: p.id, from: 'out' })}
                />
              ))}
              {outPlayers.length === 0 && <p className="bench__empty">Todos convocados</p>}
            </div>
            {meta.notes && (
              <button type="button" className="notes-card" onClick={() => setSheet({ kind: 'details' })}>
                <span className="bench__title">Notas</span>
                <span className="notes-card__text">{meta.notes}</span>
              </button>
            )}
          </div>
        )}
      </section>

      <nav
        className={`editor__tools${trashing ? ' is-trash' : ''}${drag.hoverKey === 'trash' ? ' is-over' : ''}`}
        data-drop={trashing ? 'trash' : undefined}
        aria-label="Herramientas"
      >
        <SourceChip
          label={shortName(team.name, 12)}
          color={team.shirtColor}
          ink={team.numberColor}
          dragging={drag.dragging?.kind === 'new' && drag.dragging.side === 'mine'}
          onPointerDown={(e) => drag.begin(e, { kind: 'new', side: 'mine' })}
          onActivate={() => handleTap({ kind: 'new', side: 'mine' })}
        />
        <SourceChip
          label={shortName(rivalName, 12)}
          color={meta.rivalColor}
          ink={rivalInk}
          dragging={drag.dragging?.kind === 'new' && drag.dragging.side === 'rival'}
          onPointerDown={(e) => drag.begin(e, { kind: 'new', side: 'rival' })}
          onActivate={() => handleTap({ kind: 'new', side: 'rival' })}
        />
        <ToolButton icon={<LayoutGrid size={20} />} label={doc.systemName || 'Sistema'} onClick={() => setSheet({ kind: 'system' })} />
        <ToolButton
          icon={<HalfIcon half={meta.view === 'half'} />}
          label={meta.view === 'full' ? 'Entero' : 'Medio'}
          onClick={() => setMeta((m) => ({ ...m, view: m.view === 'full' ? 'half' : 'full' }))}
        />
        <ToolButton icon={<Share2 size={20} />} label="Compartir" onClick={() => setSheet({ kind: 'export' })} />
        {trashing && (
          <div className="trash" aria-hidden="true">
            <Trash2 size={22} />
            <span>Suelta aquí para quitarlo</span>
          </div>
        )}
      </nav>

      {drag.dragging &&
        createPortal(
          <div ref={drag.ghostRef} className="ghost" aria-hidden="true">
            {drag.hint && <span className="ghost__hint">{drag.hint}</span>}
            {ghost}
          </div>,
          document.body,
        )}

      {/* ---- Hojas ---- */}
      <SideSheet
        open={sheet?.kind === 'side'}
        onClose={closeSheet}
        side={lastSide}
        name={lastSide === 'mine' ? team.name : meta.opponent}
        color={lastSide === 'mine' ? team.shirtColor : meta.rivalColor}
        keeperColor={team.gkColor}
        count={lastSide === 'mine' ? doc.slots.filter((s) => s.playerId).length : doc.rivals.length}
        max={cap}
        onName={(name) => {
          if (lastSide === 'mine') {
            if (name) updateTeam(uid, team.id, { ...teamInput, name })
          } else setMeta((m) => ({ ...m, opponent: name }))
        }}
        onColor={(color) => {
          if (lastSide === 'mine') updateTeam(uid, team.id, { ...teamInput, shirtColor: color, numberColor: inkFor(color) })
          else setMeta((m) => ({ ...m, rivalColor: color }))
        }}
        onKeeperColor={(color) => updateTeam(uid, team.id, { ...teamInput, gkColor: color })}
        onAdd={() => addFromSheet(lastSide)}
      />
      <RivalSheet
        open={sheet?.kind === 'rival'}
        onClose={closeSheet}
        rival={sheetRival}
        name={rivalName}
        onNumber={(number) => sheetRival && applyRivals((r) => setRivalNumber(r, sheetRival.id, number))}
        onRemove={() => {
          if (sheetRival) applyRivals((r) => removeRival(r, sheetRival.id))
          closeSheet()
        }}
      />
      <SlotSheet
        open={sheet?.kind === 'slot'}
        onClose={closeSheet}
        slot={sheetSlot}
        player={sheetPlayer}
        isCaptain={!!sheetPlayer && sheetPlayer.id === doc.captainId}
        onRename={(name, number) => {
          if (!sheetPlayer) return
          const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = sheetPlayer
          updatePlayer(uid, team.id, sheetPlayer.id, { ...rest, name, number })
        }}
        onChange={() => setSheet({ kind: 'picker', slotId: sheetSlot!.id })}
        onSwap={() => {
          setSelection({ kind: 'swap', slotId: sheetSlot!.id })
          closeSheet()
        }}
        onBench={() => {
          apply((s) => slotToBench(s, sheetSlot!.id))
          closeSheet()
        }}
        onCaptain={() => {
          apply((s) => setCaptain(s, s.captainId === sheetPlayer!.id ? null : sheetPlayer!.id))
          closeSheet()
        }}
        onRemove={() => {
          apply((s) => removeSlot(s, sheetSlot!.id))
          closeSheet()
        }}
        onLabel={(label) => apply((s) => setSlotLabel(s, sheetSlot!.id, label))}
      />
      <PlayerPickerSheet
        open={sheet?.kind === 'picker'}
        onClose={closeSheet}
        slot={sheetSlot}
        players={players.items}
        state={doc}
        team={team}
        onPick={(playerId) => {
          apply((s) => assignPlayer(s, playerId, sheetSlot!.id))
          closeSheet()
          haptic(10)
        }}
        onLabel={(label) => apply((s) => setSlotLabel(s, sheetSlot!.id, label))}
      />
      <SquadSheet
        open={sheet?.kind === 'squad'}
        onClose={closeSheet}
        players={players.items}
        state={doc}
        team={team}
        onToggle={(playerId, called) => apply((s) => (called ? addToBench(s, playerId) : removeFromLineup(s, playerId)))}
        onAutofill={runAutofill}
        onClearPitch={() => apply((s) => clearPitch(s))}
      />
      <SystemSheet
        open={sheet?.kind === 'system'}
        onClose={closeSheet}
        modality={initial.modality}
        current={doc.systemName}
        custom={customSystems.items}
        onPick={(system) => {
          animateNext()
          history.update((d) => ({ ...d, ...applySystem(d, system.slots), systemName: system.name }))
          closeSheet()
          haptic(10)
        }}
        onResetPositions={
          currentSystem
            ? () => {
                animateNext()
                history.update((d) => ({ ...d, ...applySystem(d, currentSystem.slots) }))
                closeSheet()
              }
            : null
        }
        onSaveAsSystem={saveAsSystem}
      />
      <DetailsSheet
        open={sheet?.kind === 'details'}
        onClose={closeSheet}
        value={{ name: meta.name, opponent: meta.opponent, matchDate: meta.matchDate, notes: meta.notes }}
        onSave={(value) => {
          setMeta((m) => ({ ...m, ...value, name: value.name.trim() || m.name }))
          closeSheet()
        }}
      />
      <ExportSheet
        open={sheet?.kind === 'export'}
        onClose={closeSheet}
        filename={`${slugify(meta.name)}.png`}
        render={() =>
          renderLineupImage({
            team,
            lineup: {
              ...meta,
              systemName: doc.systemName,
              modality: initial.modality,
              rivals: doc.rivals,
              rivalColor: meta.rivalColor,
            },
            state: doc,
            players: playerMap,
          })
        }
      />
      <UpgradeSheet open={sheet?.kind === 'upgrade'} onClose={closeSheet} />
      <MenuSheet
        open={sheet?.kind === 'menu'}
        onClose={closeSheet}
        title="Alineación"
        items={[
          ...(isGuest
            ? [
                {
                  icon: <UserPlus size={20} />,
                  label: 'Guardar mi trabajo',
                  hint: 'Crea tu cuenta y úsalo también en otros dispositivos',
                  onClick: () => setSheet({ kind: 'upgrade' }),
                },
              ]
            : []),
          { icon: <Plus size={20} />, label: 'Nueva alineación', hint: 'Empieza con el campo vacío', onClick: newBoard },
          { icon: <FileText size={20} />, label: 'Nombre, rival y notas', hint: 'Fecha del partido', onClick: () => setSheet({ kind: 'details' }) },
          {
            icon: <Star size={20} />,
            label: meta.favorite ? 'Quitar de favoritas' : 'Marcar como favorita',
            onClick: () => setMeta((m) => ({ ...m, favorite: !m.favorite })),
          },
          { icon: <Share2 size={20} />, label: 'Compartir como imagen', onClick: () => setSheet({ kind: 'export' }) },
          { icon: <Save size={20} />, label: 'Guardar como sistema', onClick: saveAsSystem },
          { icon: <Copy size={20} />, label: 'Duplicar alineación', onClick: duplicate },
          { icon: <Eraser size={20} />, label: 'Limpiar el campo', hint: 'Quita todas las fichas', onClick: clearBoard },
          { icon: <Trash2 size={20} />, label: 'Eliminar alineación', onClick: removeLineup, danger: true },
        ]}
      />
    </div>
  )
}

/** Indicador de guardado */
function SaveBadge({ state, online }: { state: SaveState; online: boolean }) {
  if (!online || state === 'offline')
    return <span className="save save--offline">Sin conexión · guardado en el móvil</span>
  if (state === 'saving') return <span className="save save--saving">Guardando…</span>
  return <span className="save save--ok">Guardado</span>
}

function ToolButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" className="tool" onClick={onClick}>
      {icon}
      <span className="tool__label">{label}</span>
    </button>
  )
}

interface SourceChipProps {
  label: string
  color: string
  ink: string
  dragging: boolean
  onPointerDown: (e: ReactPointerEvent) => void
  onActivate: () => void
}

/** Ficha de abajo: se arrastra al campo para añadir; con un toque se cambia el color */
function SourceChip({ label, color, ink, dragging, onPointerDown, onActivate }: SourceChipProps) {
  return (
    <button
      type="button"
      className={`tool tool--source${dragging ? ' is-dragging' : ''}`}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate()
        }
      }}
      aria-label={`${label}: arrastra al campo para añadir una ficha, o toca para cambiar nombre y color`}
    >
      <span className="source-disc" style={{ background: color, color: ink }} aria-hidden="true">
        <Plus size={16} strokeWidth={3} />
      </span>
      <span className="tool__label">{label}</span>
    </button>
  )
}

/** Icono de campo entero / medio campo */
function HalfIcon({ half }: { half: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      {half ? (
        <>
          <rect x="3" y="6" width="14" height="11" rx="1.5" />
          <path d="M7 6a3 3 0 0 0 6 0" />
          <rect x="7" y="13.5" width="6" height="3.5" />
        </>
      ) : (
        <>
          <rect x="4" y="2" width="12" height="16" rx="1.5" />
          <line x1="4" y1="10" x2="16" y2="10" />
          <circle cx="10" cy="10" r="2" />
        </>
      )}
    </svg>
  )
}

interface ChipProps {
  player: Player
  team: Team
  selected: boolean
  dragging: boolean
  muted?: boolean
  onPointerDown: (e: ReactPointerEvent) => void
  onActivate: () => void
}

/** Jugador del banquillo: se arrastra al campo o se toca para seleccionarlo */
function PlayerChip({ player, team, selected, dragging, muted, onPointerDown, onActivate }: ChipProps) {
  const isKeeper = player.position === 'POR'
  const label = playerLabel(player)
  return (
    <button
      type="button"
      className={`bench-chip${selected ? ' is-selected' : ''}${dragging ? ' is-dragging' : ''}${muted ? ' is-muted' : ''}`}
      onPointerDown={onPointerDown}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onActivate()
        }
      }}
      aria-pressed={selected}
      aria-label={`${label}${player.number != null ? `, dorsal ${player.number}` : ''}`}
    >
      <MiniDisc
        player={player}
        shirt={isKeeper ? team.gkColor : team.shirtColor}
        ink={isKeeper ? '#111111' : team.numberColor}
        size={30}
      />
      <span className="bench-chip__name">{shortName(label, 14)}</span>
      {player.status !== 'ok' && <span className={`dot dot--${player.status}`} aria-hidden="true" />}
    </button>
  )
}
