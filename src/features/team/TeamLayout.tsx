import { Check, ChevronDown, ChevronRight, ClipboardList, LayoutGrid, Plus, Settings, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { useTeams } from '../../data/teams'
import { MODALITIES } from '../../domain/modalities'
import type { Team } from '../../domain/types'
import { useOnline } from '../../lib/device'
import { STORAGE_KEYS, writeLocal } from '../../lib/storage'
import { Crest, FullScreenLoader } from '../../ui/bits'
import { Sheet } from '../../ui/Sheet'
import { Logo } from '../brand/Logo'
import { UpgradeSheet } from '../auth/GuestUpgrade'

interface TeamContext {
  team: Team
  teams: Team[]
}

/** Equipo activo para las pestañas del hub */
export function useTeamContext(): TeamContext {
  return useOutletContext<TeamContext>()
}

const TABS = [
  { to: '', label: 'Alineaciones', icon: ClipboardList, end: true },
  { to: 'plantilla', label: 'Plantilla', icon: Users, end: false },
  { to: 'sistemas', label: 'Sistemas', icon: LayoutGrid, end: false },
  { to: 'ajustes', label: 'Ajustes', icon: Settings, end: false },
]

/** Estructura del hub: barra superior + pestañas abajo (móvil) o lateral (escritorio) */
export function TeamLayout() {
  const { teamId } = useParams()
  const user = useUser()
  const teams = useTeams(user.uid)
  const online = useOnline()
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const team = teams.items.find((t) => t.id === teamId)

  useEffect(() => {
    if (team) writeLocal(STORAGE_KEYS.lastTeam, team.id)
  }, [team])

  if (teams.loading) return <FullScreenLoader />
  if (!team) {
    // Equipo borrado o enlace antiguo: al primero que haya o a crear uno
    if (teams.items.length > 0) return <Navigate to={`/equipo/${teams.items[0].id}`} replace />
    if (teams.fromCache && !teams.error) return <FullScreenLoader />
    return <Navigate to="/nuevo-equipo" replace />
  }

  const base = `/equipo/${team.id}`
  const switcher = (
    <button type="button" className="team-switch" onClick={() => setSwitcherOpen(true)} aria-haspopup="dialog">
      <Crest name={team.name} color={team.shirtColor} ink={team.numberColor} size={34} />
      <span className="team-switch__text">
        <span className="team-switch__name">{team.name}</span>
        <span className="team-switch__sub">{MODALITIES[team.modality].label}</span>
      </span>
      <ChevronDown size={18} className="team-switch__chev" aria-hidden="true" />
    </button>
  )

  return (
    <div className="shell">
      <aside className="sidenav" aria-label="Navegación">
        <div className="sidenav__brand">
          <Logo />
        </div>
        {switcher}
        <nav className="sidenav__nav">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={label} to={to ? `${base}/${to}` : base} end={end} className="sidenav__link">
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        {!online && <p className="offline-note">Sin conexión. Los cambios se guardan en este dispositivo.</p>}
      </aside>

      <header className="topbar">
        {switcher}
        {!online && (
          <span className="offline-pill" role="status">
            Sin conexión
          </span>
        )}
      </header>

      <main className="shell__main">
        {user.isAnonymous && (
          <button type="button" className="guest-bar" onClick={() => setUpgradeOpen(true)}>
            <span className="guest-bar__dot" aria-hidden="true" />
            <span className="guest-bar__text">
              Estás como invitado. <b>Crea tu cuenta</b> para no perder nada.
            </span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
        <Outlet context={{ team, teams: teams.items } satisfies TeamContext} />
      </main>

      <nav className="tabbar" aria-label="Secciones">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={label} to={to ? `${base}/${to}` : base} end={end} className="tabbar__link">
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <TeamSwitcherSheet open={switcherOpen} onClose={() => setSwitcherOpen(false)} teams={teams.items} current={team} />
      <UpgradeSheet open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  )
}

function TeamSwitcherSheet({
  open,
  onClose,
  teams,
  current,
}: {
  open: boolean
  onClose: () => void
  teams: Team[]
  current: Team
}) {
  const navigate = useNavigate()
  return (
    <Sheet open={open} onClose={onClose} title="Mis equipos" size="sm">
      <div className="rows">
        {teams.map((t) => (
          <button
            key={t.id}
            type="button"
            className="prow prow--button"
            onClick={() => {
              onClose()
              navigate(`/equipo/${t.id}`)
            }}
          >
            <Crest name={t.name} color={t.shirtColor} ink={t.numberColor} size={36} />
            <span className="prow__main">
              <span className="prow__name">{t.name}</span>
              <span className="prow__sub">{MODALITIES[t.modality].label}</span>
            </span>
            {t.id === current.id && <Check size={20} className="accent-text" aria-label="Equipo actual" />}
          </button>
        ))}
        <button
          type="button"
          className="prow prow--button prow--add"
          onClick={() => {
            onClose()
            navigate('/nuevo-equipo')
          }}
        >
          <span className="prow__plus" aria-hidden="true">
            <Plus size={20} />
          </span>
          <span className="prow__main">
            <span className="prow__name">Nuevo equipo</span>
            <span className="prow__sub">Por ejemplo, otra categoría</span>
          </span>
        </button>
      </div>
    </Sheet>
  )
}
