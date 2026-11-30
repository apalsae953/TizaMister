import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useUser } from '../../auth/AuthProvider'
import { useLeave } from '../../auth/useLeave'
import { createTeam, useTeams } from '../../data/teams'
import { Logo } from '../brand/Logo'
import { DEFAULT_TEAM, TeamForm } from './TeamForm'

/** Crear equipo (también es la bienvenida la primera vez) */
export function NewTeamPage() {
  const user = useUser()
  const navigate = useNavigate()
  const teams = useTeams(user.uid)
  const leave = useLeave()
  const first = !teams.loading && teams.items.length === 0
  const firstName = user.displayName?.split(' ')[0]

  return (
    <div className="onboard">
      <header className="onboard__top">
        {first ? (
          <Logo />
        ) : (
          <Link to="/" className="link-btn">
            <ArrowLeft size={18} aria-hidden="true" /> Volver
          </Link>
        )}
      </header>
      <main className="onboard__card">
        <p className="onboard__kicker">{first ? `Hola${firstName ? `, ${firstName}` : ''}` : 'Nuevo equipo'}</p>
        <h1 className="onboard__title">{first ? 'Empecemos por tu equipo' : '¿Qué equipo entrenas?'}</h1>
        <p className="onboard__lead">Después podrás añadir más equipos (por ejemplo, otra categoría).</p>
        <TeamForm
          initial={DEFAULT_TEAM}
          submitLabel="Crear equipo"
          onSubmit={(value) => {
            const id = createTeam(user.uid, value)
            // Directo al campo, con una pizarra vacía
            navigate(`/equipo/${id}/campo`, { replace: true })
          }}
        />
      </main>
      {first && (
        <footer className="onboard__foot">
          <span className="muted">{user.isAnonymous ? 'Modo invitado' : user.email}</span>
          <button type="button" className="link-btn" onClick={() => void leave()}>
            {user.isAnonymous ? 'Salir' : 'Cerrar sesión'}
          </button>
        </footer>
      )}
    </div>
  )
}
