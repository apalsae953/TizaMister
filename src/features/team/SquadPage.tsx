import { ClipboardPaste, Plus, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useUser } from '../../auth/AuthProvider'
import { createPlayer, createPlayers, deletePlayer, updatePlayer, usePlayers } from '../../data/players'
import { POSITION_GROUPS, STATUS_INFO } from '../../domain/positions'
import type { Player, PlayerStatus, PositionGroup } from '../../domain/types'
import { Button } from '../../ui/Button'
import { EmptyState, Eyebrow, Spinner } from '../../ui/bits'
import { useUi } from '../../ui/UiProvider'
import { PasteListSheet } from './PasteListSheet'
import { PlayerRow } from './PlayerRow'
import { PlayerSheet } from './PlayerSheet'
import { useTeamContext } from './TeamLayout'
import { playerLabel, plural } from '../../lib/format'

// Resumen de bajas: "2 lesionados", "1 duda"...
const STATUS_WORDS: Partial<Record<PlayerStatus, [string, string]>> = {
  doubt: ['duda', 'dudas'],
  injured: ['lesionado', 'lesionados'],
  suspended: ['sancionado', 'sancionados'],
  unavailable: ['baja', 'bajas'],
}

export function SquadPage() {
  const { team } = useTeamContext()
  const user = useUser()
  const ui = useUi()
  const players = usePlayers(user.uid, team.id)
  const [editing, setEditing] = useState<Player | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [defaultPosition, setDefaultPosition] = useState<PositionGroup>('MED')

  const openNew = (position: PositionGroup = 'MED') => {
    setEditing(null)
    setDefaultPosition(position)
    setSheetOpen(true)
  }

  const counts = players.items.reduce(
    (acc, p) => ({ ...acc, [p.status]: (acc[p.status] ?? 0) + 1 }),
    {} as Partial<Record<PlayerStatus, number>>,
  )
  const available = players.items.filter((p) => STATUS_INFO[p.status].available).length

  const remove = async (player: Player) => {
    const ok = await ui.confirm({
      title: `¿Eliminar a ${playerLabel(player)}?`,
      message: 'Se quitará también de las alineaciones donde aparezca.',
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (!ok) return
    deletePlayer(user.uid, team.id, player.id)
    setSheetOpen(false)
  }

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Plantilla</h1>
          <p className="page__sub">
            {players.items.length === 0
              ? 'Tus jugadores, sus dorsales y su estado'
              : `${players.items.length} jugadores · ${available} disponibles`}
          </p>
        </div>
        <div className="page__actions">
          <Button icon={<ClipboardPaste size={18} />} onClick={() => setPasteOpen(true)}>
            Pegar lista
          </Button>
          <Button variant="primary" icon={<UserPlus size={18} />} onClick={() => openNew()} className="only-wide">
            Añadir jugador
          </Button>
        </div>
      </div>

      {players.items.length > 0 && (counts.injured || counts.suspended || counts.doubt || counts.unavailable) ? (
        <div className="status-strip" aria-label="Resumen de estado">
          {(Object.keys(STATUS_WORDS) as PlayerStatus[]).map((s) =>
            counts[s] ? (
              <span key={s} className={`pill pill--${s}`}>
                {plural(counts[s]!, STATUS_WORDS[s]![0], STATUS_WORDS[s]![1])}
              </span>
            ) : null,
          )}
        </div>
      ) : null}

      {players.loading ? (
        <div className="page__loading">
          <Spinner />
        </div>
      ) : players.items.length === 0 ? (
        <EmptyState
          title="Añade a tus jugadores"
          art="players"
          action={
            <div className="empty__buttons">
              <Button variant="primary" icon={<UserPlus size={18} />} onClick={() => openNew()}>
                Añadir jugador
              </Button>
              <Button icon={<ClipboardPaste size={18} />} onClick={() => setPasteOpen(true)}>
                Pegar una lista
              </Button>
            </div>
          }
        >
          ¿Tienes la lista en WhatsApp o en un Excel? Cópiala y pégala: se crean todos de una vez.
        </EmptyState>
      ) : (
        POSITION_GROUPS.map((group) => {
          const items = players.items.filter((p) => p.position === group.id)
          return (
            <section key={group.id} className="group">
              <Eyebrow
                aside={
                  <button type="button" className="link-btn" onClick={() => openNew(group.id)}>
                    <Plus size={16} aria-hidden="true" /> Añadir
                  </button>
                }
              >
                {group.plural} · {items.length}
              </Eyebrow>
              {items.length === 0 ? (
                <p className="group__empty">Sin {group.plural.toLowerCase()}.</p>
              ) : (
                <div className="rows rows--card">
                  {items.map((p) => (
                    <PlayerRow
                      key={p.id}
                      player={p}
                      team={team}
                      dimmed={!STATUS_INFO[p.status].available}
                      onClick={() => {
                        setEditing(p)
                        setSheetOpen(true)
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          )
        })
      )}

      <button type="button" className="fab" onClick={() => openNew()} aria-label="Añadir jugador">
        <UserPlus size={24} />
      </button>

      <PlayerSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        player={editing}
        squad={players.items}
        defaultPosition={defaultPosition}
        onSave={(input, addAnother) => {
          if (editing) updatePlayer(user.uid, team.id, editing.id, input)
          else createPlayer(user.uid, team.id, input)
          if (addAnother) ui.toast(`${input.name} añadido`, { tone: 'success' })
          else setSheetOpen(false)
        }}
        onDelete={editing ? () => void remove(editing) : undefined}
      />

      <PasteListSheet
        open={pasteOpen}
        onClose={() => setPasteOpen(false)}
        onAdd={(list) => {
          createPlayers(user.uid, team.id, list)
          setPasteOpen(false)
          ui.toast(`${list.length} jugadores añadidos`, { tone: 'success' })
        }}
      />
    </div>
  )
}
