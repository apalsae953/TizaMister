import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth, useUser } from './auth/AuthProvider'
import { createLineup, emptyLineupInput, useLineups } from './data/lineups'
import { createTeam, useTeam, useTeams } from './data/teams'
import { Landing } from './features/auth/Landing'
import { LineupsPage } from './features/team/LineupsPage'
import { NewTeamPage } from './features/team/NewTeamPage'
import { SettingsPage } from './features/team/SettingsPage'
import { SquadPage } from './features/team/SquadPage'
import { SystemsPage } from './features/team/SystemsPage'
import { DEFAULT_TEAM } from './features/team/TeamForm'
import { TeamLayout } from './features/team/TeamLayout'
import { readLocal, STORAGE_KEYS } from './lib/storage'
import { FullScreenLoader } from './ui/bits'
import { UiProvider } from './ui/UiProvider'

// Pantallas que se cargan solo cuando hacen falta (arranque más rápido)
const LineupEditorPage = lazy(() =>
  import('./features/editor/LineupEditor').then((m) => ({ default: m.LineupEditorPage })),
)
const SystemEditorPage = lazy(() =>
  import('./features/systems/SystemEditor').then((m) => ({ default: m.SystemEditorPage })),
)
const EmailAuthPage = lazy(() => import('./features/auth/EmailAuthPage').then((m) => ({ default: m.EmailAuthPage })))
const LegalPage = lazy(() => import('./features/legal/LegalPage').then((m) => ({ default: m.LegalPage })))

/** Solo con sesión iniciada */
function RequireAuth() {
  const auth = useAuth()
  if (auth.status === 'loading') return <FullScreenLoader />
  if (auth.status === 'signedOut') return <Navigate to="/" replace />
  return <Outlet />
}

/** Solo sin sesión (si ya has entrado, a tu equipo) */
function GuestOnly({ children }: { children: ReactNode }) {
  const auth = useAuth()
  if (auth.status === 'loading') return <FullScreenLoader />
  if (auth.status === 'signedIn') return <Navigate to="/" replace />
  return <>{children}</>
}

/**
 * Con sesión: directo al campo. Abre el último equipo usado y, la primera
 * vez, crea "Mi equipo" con una pizarra vacía (todo se edita después).
 */
function TeamRedirect({ uid }: { uid: string }) {
  const teams = useTeams(uid)
  const navigate = useNavigate()
  const creating = useRef(false)
  useEffect(() => {
    if (teams.loading || creating.current) return
    const last = readLocal(STORAGE_KEYS.lastTeam)
    const target = teams.items.find((t) => t.id === last) ?? teams.items[0]
    if (target) {
      navigate(`/equipo/${target.id}/campo`, { replace: true })
      return
    }
    if (teams.error) {
      navigate('/nuevo-equipo', { replace: true })
      return
    }
    // Sin equipos: solo si el servidor lo confirma (la caché podría estar vacía)
    if (teams.fromCache) return
    creating.current = true
    const teamId = createTeam(uid, { ...DEFAULT_TEAM, name: 'Mi equipo' })
    const lineupId = createLineup(uid, teamId, emptyLineupInput(DEFAULT_TEAM.modality, 'Mi alineación'))
    navigate(`/equipo/${teamId}/alineacion/${lineupId}`, { replace: true })
  }, [uid, teams.loading, teams.items, teams.fromCache, teams.error, navigate])
  return <FullScreenLoader />
}

/** Abre la última pizarra de un equipo (o la primera, o crea una vacía) */
function OpenBoard() {
  const { teamId = '' } = useParams()
  const user = useUser()
  const navigate = useNavigate()
  const team = useTeam(user.uid, teamId)
  const lineups = useLineups(user.uid, teamId)
  const creating = useRef(false)
  useEffect(() => {
    if (creating.current || lineups.loading || team.loading) return
    const last = readLocal(STORAGE_KEYS.lastLineup)
    const target = lineups.items.find((l) => l.id === last) ?? lineups.items[0]
    if (target) {
      navigate(`/equipo/${teamId}/alineacion/${target.id}`, { replace: true })
      return
    }
    if (lineups.error || team.error || team.missing) {
      navigate(team.missing ? '/' : `/equipo/${teamId}`, { replace: true })
      return
    }
    if (lineups.fromCache || !team.data) return
    creating.current = true
    const id = createLineup(user.uid, teamId, emptyLineupInput(team.data.modality, 'Mi alineación'))
    navigate(`/equipo/${teamId}/alineacion/${id}`, { replace: true })
  }, [user.uid, teamId, team.loading, team.data, team.missing, team.error, lineups.loading, lineups.items, lineups.fromCache, lineups.error, navigate])
  return <FullScreenLoader />
}

function Home() {
  const auth = useAuth()
  if (auth.status === 'loading') return <FullScreenLoader />
  if (auth.status === 'signedOut') return <Landing />
  return <TeamRedirect uid={auth.user.uid} />
}

export function App() {
  return (
    <AuthProvider>
      <UiProvider>
        <BrowserRouter>
          <Suspense fallback={<FullScreenLoader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route
                path="/entrar"
                element={
                  <GuestOnly>
                    <EmailAuthPage />
                  </GuestOnly>
                }
              />
              <Route path="/legal/:doc" element={<LegalPage />} />
              <Route element={<RequireAuth />}>
                <Route path="/nuevo-equipo" element={<NewTeamPage />} />
                <Route path="/equipo/:teamId" element={<TeamLayout />}>
                  <Route index element={<LineupsPage />} />
                  <Route path="plantilla" element={<SquadPage />} />
                  <Route path="sistemas" element={<SystemsPage />} />
                  <Route path="ajustes" element={<SettingsPage />} />
                </Route>
                <Route path="/equipo/:teamId/campo" element={<OpenBoard />} />
                <Route path="/equipo/:teamId/alineacion/:lineupId" element={<LineupEditorPage />} />
                <Route path="/equipo/:teamId/sistema/:systemId" element={<SystemEditorPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </UiProvider>
    </AuthProvider>
  )
}
