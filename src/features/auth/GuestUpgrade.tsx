import { Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { authErrorMessage, upgradeGuestWithEmail, upgradeGuestWithGoogle } from '../../auth/actions'
import { Button } from '../../ui/Button'
import { TextField } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { useUi } from '../../ui/UiProvider'
import { GoogleIcon } from './Landing'

/**
 * Para invitados: crear cuenta (Google o email) conservando todo lo que ya
 * han hecho. Se usa en Ajustes y en la hoja que abre el aviso de invitado.
 */
export function GuestUpgrade({ onDone }: { onDone?: () => void }) {
  const ui = useUi()
  const [withEmail, setWithEmail] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const google = async () => {
    setBusy(true)
    setError('')
    try {
      const result = await upgradeGuestWithGoogle(() =>
        ui.confirm({
          title: 'Esa cuenta de Google ya está en la app',
          message:
            'Si entras con ella verás lo que tienes guardado allí, y lo que has hecho como invitado se borrará. ¿Continuar?',
          confirmLabel: 'Entrar con esa cuenta',
          danger: true,
        }),
      )
      if (result === 'linked') {
        ui.toast('Cuenta creada: ya está todo guardado', { tone: 'success' })
        onDone?.()
      } else if (result === 'switched') {
        window.location.assign('/')
      }
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const submitEmail = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (password !== password2) {
      setError('Las dos contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      await upgradeGuestWithEmail(email, password, name)
      ui.toast('Cuenta creada: ya está todo guardado', { tone: 'success' })
      onDone?.()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="upgrade">
      <p className="upgrade__text">
        Ahora estás como <b>invitado</b>: tu sesión solo existe en este dispositivo y se perdería si borras los datos
        del navegador. Crea tu cuenta y se guardará todo lo que ya has hecho, también para usarlo en otros
        dispositivos.
      </p>
      <Button variant="primary" size="lg" block icon={<GoogleIcon />} onClick={google} disabled={busy}>
        Guardar con Google
      </Button>
      {!withEmail ? (
        <Button size="lg" block icon={<Mail size={18} />} onClick={() => setWithEmail(true)} disabled={busy}>
          Guardar con email
        </Button>
      ) : (
        <form className="form upgrade__form" onSubmit={submitEmail}>
          <TextField
            label="Tu nombre"
            value={name}
            autoComplete="name"
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
          <TextField
            label="Correo electrónico"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <TextField
            label="Contraseña"
            type="password"
            autoComplete="new-password"
            hint="Al menos 8 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <TextField
            label="Repite la contraseña"
            type="password"
            autoComplete="new-password"
            value={password2}
            error={password2 && password2 !== password && password2.length >= password.length ? 'No coincide' : undefined}
            onChange={(e) => setPassword2(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" size="lg" block disabled={busy || !email}>
            {busy ? 'Un momento…' : 'Crear cuenta'}
          </Button>
        </form>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Hoja con el formulario anterior (se abre desde el aviso de invitado) */
export function UpgradeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Guarda tu trabajo" subtitle="Crea tu cuenta en un momento" size="sm">
      <GuestUpgrade onDone={onClose} />
    </Sheet>
  )
}
