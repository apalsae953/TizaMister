import { Download, LogOut, Plus, Share, Smartphone, Trash2, UserX } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { deleteAccount, usesPassword, authErrorMessage } from '../../auth/actions'
import { useUser } from '../../auth/AuthProvider'
import { useLeave } from '../../auth/useLeave'
import { GuestUpgrade } from '../auth/GuestUpgrade'
import { exportAccountData } from '../../data/account'
import { deleteTeam, updateTeam } from '../../data/teams'
import { APP_NAME, APP_VERSION } from '../../config/app'
import { downloadBlob } from '../../lib/device'
import { reportError } from '../../lib/errors'
import { isIOS, isStandalone, useInstallPrompt } from '../../lib/install'
import { getThemePref, setThemePref, type ThemePref } from '../../lib/theme'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { useUi } from '../../ui/UiProvider'
import { TeamForm } from './TeamForm'
import { useTeamContext } from './TeamLayout'

export function SettingsPage() {
  const { team, teams } = useTeamContext()
  const user = useUser()
  const ui = useUi()
  const navigate = useNavigate()
  const install = useInstallPrompt()
  const leave = useLeave()
  const [theme, setTheme] = useState<ThemePref>(getThemePref())
  const [busy, setBusy] = useState<string | null>(null)

  const exportData = async () => {
    setBusy('export')
    try {
      const data = await exportAccountData(user.uid, user.email)
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      downloadBlob(blob, `${APP_NAME.toLowerCase()}-mis-datos-${new Date().toISOString().slice(0, 10)}.json`)
    } catch (error) {
      reportError(error, 'No se pudieron exportar los datos')
    } finally {
      setBusy(null)
    }
  }

  const removeTeam = async () => {
    const ok = await ui.confirm({
      title: `¿Eliminar “${team.name}”?`,
      message: 'Se borrarán su plantilla y todas sus alineaciones en todos tus dispositivos. No se puede deshacer.',
      confirmLabel: 'Eliminar equipo',
      danger: true,
    })
    if (!ok) return
    setBusy('team')
    try {
      await deleteTeam(user.uid, team)
      const next = teams.find((t) => t.id !== team.id)
      navigate(next ? `/equipo/${next.id}` : '/nuevo-equipo', { replace: true })
    } catch (error) {
      reportError(error, 'No se pudo eliminar el equipo')
    } finally {
      setBusy(null)
    }
  }

  const removeAccount = async () => {
    const ok = await ui.confirm({
      title: '¿Eliminar tu cuenta?',
      message: (
        <>
          Se borrarán <b>todos tus equipos, jugadores, alineaciones y sistemas</b> y la cuenta. No se puede deshacer.
          Si quieres conservar una copia, descarga antes tus datos.
        </>
      ),
      confirmLabel: 'Eliminar todo',
      danger: true,
    })
    if (!ok) return
    let password: string | undefined
    if (usesPassword(user)) {
      const value = await ui.prompt({
        title: 'Confirma que eres tú',
        label: 'Contraseña',
        inputType: 'password',
        confirmLabel: 'Eliminar cuenta',
        maxLength: 200,
      })
      if (!value) return
      password = value
    }
    setBusy('account')
    try {
      await deleteAccount(user, password)
    } catch (error) {
      const message = authErrorMessage(error)
      if (message) ui.toast(message, { tone: 'error' })
      setBusy(null)
    }
  }

  return (
    <div className="page page--narrow">
      <div className="page__head">
        <div>
          <h1 className="page__title">Ajustes</h1>
          <p className="page__sub">Equipo, apariencia y cuenta</p>
        </div>
      </div>

      <section className="panel">
        <h2 className="panel__title">Equipo</h2>
        <TeamForm
          key={team.id}
          initial={{
            name: team.name,
            modality: team.modality,
            shirtColor: team.shirtColor,
            numberColor: team.numberColor,
            gkColor: team.gkColor,
          }}
          submitLabel="Guardar cambios"
          modalityHint="Las alineaciones ya creadas mantienen su modalidad."
          onSubmit={(value) => {
            updateTeam(user.uid, team.id, value)
            ui.toast('Equipo guardado', { tone: 'success' })
          }}
        />
        <div className="panel__row">
          <Button icon={<Plus size={18} />} onClick={() => navigate('/nuevo-equipo')}>
            Crear otro equipo
          </Button>
        </div>
      </section>

      <section className="panel">
        <h2 className="panel__title">Apariencia</h2>
        <Segmented
          label="Tema"
          value={theme}
          onChange={(value) => {
            setTheme(value)
            setThemePref(value)
          }}
          options={[
            { value: 'system', label: 'Automático' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
        <p className="field__hint">El tema claro se lee mejor a pleno sol en el campo.</p>
      </section>

      {!isStandalone() && (
        <section className="panel">
          <h2 className="panel__title">Instalar en el móvil</h2>
          {install.available ? (
            <>
              <p className="panel__text">Tenla como una app más, a pantalla completa y sin barra del navegador.</p>
              <Button variant="primary" icon={<Smartphone size={18} />} onClick={install.install}>
                Instalar {APP_NAME}
              </Button>
            </>
          ) : isIOS() ? (
            <p className="panel__text">
              En iPhone: pulsa <Share size={16} className="inline-icon" aria-label="Compartir" /> <b>Compartir</b> en
              Safari y luego <b>Añadir a pantalla de inicio</b>.
            </p>
          ) : (
            <p className="panel__text">
              Abre el menú del navegador y elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.
            </p>
          )}
        </section>
      )}

      {user.isAnonymous ? (
        <section className="panel panel--accent" id="cuenta">
          <h2 className="panel__title">Guarda tu trabajo</h2>
          <GuestUpgrade />
          <div className="panel__row">
            <Button icon={<Download size={18} />} onClick={exportData} disabled={busy === 'export'}>
              {busy === 'export' ? 'Preparando…' : 'Descargar mis datos'}
            </Button>
            <Button variant="ghost" icon={<LogOut size={18} />} onClick={() => void leave()}>
              Salir del modo invitado
            </Button>
          </div>
        </section>
      ) : (
      <section className="panel" id="cuenta">
        <h2 className="panel__title">Cuenta</h2>
        <div className="account">
          {user.photoURL ? (
            <img className="account__avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span className="account__avatar account__avatar--empty" aria-hidden="true">
              {(user.displayName ?? user.email ?? '?').slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="account__text">
            <span className="account__name">{user.displayName ?? 'Entrenador'}</span>
            <span className="account__mail">{user.email}</span>
          </span>
        </div>
        <p className="panel__text muted">Entra con esta cuenta en cualquier dispositivo y verás lo mismo.</p>
        <div className="panel__row">
          <Button icon={<Download size={18} />} onClick={exportData} disabled={busy === 'export'}>
            {busy === 'export' ? 'Preparando…' : 'Descargar mis datos'}
          </Button>
          <Button icon={<LogOut size={18} />} onClick={() => void leave()}>
            Cerrar sesión
          </Button>
        </div>
      </section>
      )}

      <section className="panel panel--danger">
        <h2 className="panel__title">Zona peligrosa</h2>
        <div className="panel__row">
          <Button variant="danger" icon={<Trash2 size={18} />} onClick={removeTeam} disabled={busy === 'team'}>
            {busy === 'team' ? 'Eliminando…' : 'Eliminar este equipo'}
          </Button>
          {!user.isAnonymous && (
            <Button variant="danger" icon={<UserX size={18} />} onClick={removeAccount} disabled={busy === 'account'}>
              {busy === 'account' ? 'Eliminando…' : 'Eliminar mi cuenta'}
            </Button>
          )}
        </div>
      </section>

      <footer className="legal-links">
        <Link to="/legal/privacidad">Privacidad</Link>
        <Link to="/legal/terminos">Términos</Link>
        <Link to="/legal/aviso-legal">Aviso legal</Link>
        <Link to="/legal/almacenamiento">Cookies y almacenamiento</Link>
        <span className="muted">
          {APP_NAME} {APP_VERSION}
        </span>
      </footer>
    </div>
  )
}
