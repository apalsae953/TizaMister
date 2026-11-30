import { ArrowLeft, Eye, EyeOff, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  authErrorMessage,
  registerWithEmail,
  resetPassword,
  signInAsGuest,
  signInWithEmail,
  signInWithGoogle,
} from '../../auth/actions'
import { Button } from '../../ui/Button'
import { Segmented } from '../../ui/Choice'
import { Field, TextField } from '../../ui/Field'
import { Logo } from '../brand/Logo'
import { GoogleIcon } from './Landing'

type Mode = 'login' | 'register' | 'reset'

/** Entrar o crear cuenta con correo y contraseña */
export function EmailAuthPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Al crear la cuenta se escribe dos veces, para no equivocarse sin darse cuenta
  const [password2, setPassword2] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setInfo('')
    if (mode === 'register' && password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.')
      return
    }
    if (mode === 'register' && password !== password2) {
      setError('Las dos contraseñas no coinciden.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'login') await signInWithEmail(email, password)
      else if (mode === 'register') await registerWithEmail(email, password, name)
      else {
        await resetPassword(email)
        // Mismo mensaje exista o no la cuenta (no revelamos qué correos están registrados)
        setInfo('Si hay una cuenta con ese correo, te llegará un enlace para crear una contraseña nueva.')
      }
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    setError('')
    try {
      await signInWithGoogle()
    } catch (e) {
      setError(authErrorMessage(e))
    }
  }

  return (
    <div className="auth">
      <header className="auth__top">
        <Link to="/" className="link-btn">
          <ArrowLeft size={18} aria-hidden="true" /> Inicio
        </Link>
        <Logo />
      </header>
      <main className="auth__card">
        <h1 className="auth__title">
          {mode === 'login' ? 'Entrar' : mode === 'register' ? 'Crear cuenta' : 'Recuperar contraseña'}
        </h1>

        {mode !== 'reset' && (
          <Segmented
            label="Elegir"
            value={mode}
            onChange={(m) => {
              setMode(m)
              setError('')
            }}
            options={[
              { value: 'login', label: 'Ya tengo cuenta' },
              { value: 'register', label: 'Soy nuevo' },
            ]}
          />
        )}

        <form className="form" onSubmit={submit} noValidate>
          {mode === 'register' && (
            <TextField
              label="Tu nombre"
              value={name}
              autoComplete="name"
              maxLength={60}
              placeholder="Cómo quieres que te llamemos"
              onChange={(e) => setName(e.target.value)}
            />
          )}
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
          {mode !== 'reset' && (
            <Field label="Contraseña" hint={mode === 'register' ? 'Al menos 8 caracteres' : undefined}>
              {(id) => (
                <div className="input-wrap">
                  <input
                    id={id}
                    className="input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === 'register' ? 8 : undefined}
                  />
                  <button
                    type="button"
                    className="input-wrap__btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              )}
            </Field>
          )}
          {mode === 'register' && (
            <Field
              label="Repite la contraseña"
              error={password2 && password2 !== password && password2.length >= password.length ? 'No coincide' : undefined}
            >
              {(id) => (
                <input
                  id={id}
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  required
                />
              )}
            </Field>
          )}

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {info && (
            <p className="form-info" role="status">
              {info}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" block disabled={busy || !email}>
            {busy
              ? 'Un momento…'
              : mode === 'login'
                ? 'Entrar'
                : mode === 'register'
                  ? 'Crear cuenta'
                  : 'Enviar enlace'}
          </Button>
        </form>

        {mode === 'login' && (
          <button type="button" className="link-btn auth__forgot" onClick={() => setMode('reset')}>
            He olvidado mi contraseña
          </button>
        )}
        {mode === 'reset' && (
          <button type="button" className="link-btn auth__forgot" onClick={() => setMode('login')}>
            Volver a entrar
          </button>
        )}

        <div className="auth__divider">
          <span>o</span>
        </div>
        <Button size="lg" block icon={<GoogleIcon />} onClick={google}>
          Continuar con Google
        </Button>
        <Button
          variant="ghost"
          size="lg"
          block
          icon={<UserRound size={18} />}
          onClick={async () => {
            setError('')
            try {
              await signInAsGuest()
            } catch (e) {
              setError(authErrorMessage(e))
            }
          }}
        >
          Entrar como invitado
        </Button>

        {mode === 'register' && (
          <p className="landing__legal">
            Al crear la cuenta aceptas los <Link to="/legal/terminos">Términos</Link> y la{' '}
            <Link to="/legal/privacidad">Política de privacidad</Link>. Debes tener al menos 14 años.
          </p>
        )}
      </main>
    </div>
  )
}
