import { Copy, ExternalLink, MoreVertical, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { createLineup, deleteLineup, duplicateLineup, updateLineup, useLineups } from '../../data/lineups'
import { usePlayers } from '../../data/players'
import { useCustomSystems } from '../../data/systems'
import { findPreset } from '../../domain/formations'
import { LIMITS } from '../../domain/limits'
import type { Lineup, SystemDef } from '../../domain/types'
import { formatMatchDate, relativeTime } from '../../lib/format'
import { Button, IconButton } from '../../ui/Button'
import { EmptyState, Spinner } from '../../ui/bits'
import { useUi } from '../../ui/UiProvider'
import { MenuSheet } from '../editor/MenuSheet'
import { PitchThumb } from '../pitch/PitchThumb'
import { NewLineupSheet } from './NewLineupSheet'
import { useTeamContext } from './TeamLayout'

export function LineupsPage() {
  const { team } = useTeamContext()
  const user = useUser()
  const ui = useUi()
  const navigate = useNavigate()
  const location = useLocation()
  const lineups = useLineups(user.uid, team.id)
  const players = usePlayers(user.uid, team.id)
  const customSystems = useCustomSystems(user.uid)
  const [query, setQuery] = useState('')
  const [menuFor, setMenuFor] = useState<Lineup | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  // Se puede llegar desde "Sistemas" con un sistema ya elegido
  const [presetName] = useState(() => (location.state as { system?: string } | null)?.system)
  const [creating, setCreating] = useState(!!presetName)
  useEffect(() => {
    // Limpia el estado de navegación para que no se reabra al volver atrás
    if (location.state) navigate(location.pathname, { replace: true, state: null })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const presetSystem: SystemDef | null = presetName
    ? (findPreset(team.modality, presetName) ?? customSystems.items.find((s) => s.name === presetName) ?? null)
    : null

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return lineups.items
    return lineups.items.filter((l) =>
      [l.name, l.opponent, l.systemName].some((field) => field.toLowerCase().includes(q)),
    )
  }, [lineups.items, query])

  const create = (input: Parameters<typeof createLineup>[2]) => {
    const id = createLineup(user.uid, team.id, input)
    setCreating(false)
    navigate(`/equipo/${team.id}/alineacion/${id}`)
  }

  const rename = async (lineup: Lineup) => {
    const name = await ui.prompt({
      title: 'Renombrar',
      label: 'Nombre de la alineación',
      initial: lineup.name,
      maxLength: LIMITS.lineupName,
    })
    if (name) void updateLineup(user.uid, team.id, lineup.id, { name })
  }

  const remove = async (lineup: Lineup) => {
    const ok = await ui.confirm({
      title: '¿Eliminar esta alineación?',
      message: `“${lineup.name}” se borrará en todos tus dispositivos.`,
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (ok) deleteLineup(user.uid, team.id, lineup.id)
  }

  const suggestedName = `Alineación ${lineups.items.length + 1}`

  return (
    <div className="page">
      <div className="page__head">
        <div>
          <h1 className="page__title">Alineaciones</h1>
          <p className="page__sub">
            {lineups.items.length === 0
              ? 'Prepara tu once y guárdalo con el nombre que quieras'
              : `${lineups.items.length} guardada${lineups.items.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <Button variant="primary" icon={<Plus size={18} />} onClick={() => setCreating(true)} className="only-wide">
          Nueva alineación
        </Button>
      </div>

      {lineups.items.length > 4 && (
        <div className="search search--page">
          <Search size={18} aria-hidden="true" />
          <input
            className="search__input"
            type="search"
            placeholder="Buscar por nombre, rival o sistema"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Buscar alineación"
          />
        </div>
      )}

      {lineups.loading ? (
        <div className="page__loading">
          <Spinner />
        </div>
      ) : lineups.items.length === 0 ? (
        <EmptyState
          title="Tu primera alineación"
          action={
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setCreating(true)}>
              Crear alineación
            </Button>
          }
        >
          {players.items.length === 0 ? (
            <>
              Consejo: añade antes a tus jugadores en <Link to={`/equipo/${team.id}/plantilla`}>Plantilla</Link> y la app
              colocará el once por ti.
            </>
          ) : (
            'Elige un sistema y la app coloca a tus jugadores. Después muévelos con el dedo.'
          )}
        </EmptyState>
      ) : filtered.length === 0 ? (
        <EmptyState title="Sin resultados" art="search">
          No hay alineaciones que coincidan con “{query}”.
        </EmptyState>
      ) : (
        <ul className="lcards">
          {filtered.map((lineup) => {
            const starters = lineup.slots.filter((s) => s.playerId).length
            const meta = [
              lineup.systemName,
              lineup.opponent && `vs ${lineup.opponent}`,
              formatMatchDate(lineup.matchDate),
            ].filter(Boolean)
            return (
              <li key={lineup.id} className="lcard">
                <Link to={`/equipo/${team.id}/alineacion/${lineup.id}`} className="lcard__link">
                  <PitchThumb
                    slots={lineup.slots}
                    color={team.shirtColor}
                    rivals={lineup.rivals}
                    rivalColor={lineup.rivalColor}
                    className="lcard__thumb"
                  />
                  <span className="lcard__body">
                    <span className="lcard__name">
                      {lineup.favorite && <Star size={14} className="lcard__star" aria-label="Favorita" />}
                      {lineup.name}
                    </span>
                    <span className="lcard__meta">{meta.join(' · ')}</span>
                    <span className="lcard__foot">
                      <span className="lcard__count">
                        {starters} en el campo · {lineup.bench.length} supl.
                      </span>
                      <span>{relativeTime(lineup.updatedAt)}</span>
                    </span>
                  </span>
                </Link>
                <IconButton
                  label={`Opciones de ${lineup.name}`}
                  onClick={() => {
                    setMenuFor(lineup)
                    setMenuOpen(true)
                  }}
                  className="lcard__more"
                >
                  <MoreVertical size={20} />
                </IconButton>
              </li>
            )
          })}
        </ul>
      )}

      <button type="button" className="fab" onClick={() => setCreating(true)} aria-label="Nueva alineación">
        <Plus size={26} />
      </button>

      <NewLineupSheet
        open={creating}
        onClose={() => setCreating(false)}
        modality={team.modality}
        players={players.items}
        customSystems={customSystems.items}
        suggestedName={suggestedName}
        presetSystem={presetSystem}
        onCreate={create}
      />

      <MenuSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={menuFor?.name ?? ''}
        items={
          menuFor
            ? [
                {
                  icon: <ExternalLink size={20} />,
                  label: 'Abrir',
                  onClick: () => navigate(`/equipo/${team.id}/alineacion/${menuFor.id}`),
                },
                {
                  icon: <Star size={20} />,
                  label: menuFor.favorite ? 'Quitar de favoritas' : 'Marcar como favorita',
                  onClick: () => void updateLineup(user.uid, team.id, menuFor.id, { favorite: !menuFor.favorite }),
                },
                { icon: <Pencil size={20} />, label: 'Renombrar', onClick: () => void rename(menuFor) },
                {
                  icon: <Copy size={20} />,
                  label: 'Duplicar',
                  onClick: () => {
                    duplicateLineup(user.uid, team.id, menuFor)
                    ui.toast('Copia creada')
                  },
                },
                { icon: <Trash2 size={20} />, label: 'Eliminar', onClick: () => void remove(menuFor), danger: true },
              ]
            : []
        }
      />
    </div>
  )
}
