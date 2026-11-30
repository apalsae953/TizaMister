import { Mail, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authErrorMessage, signInAsGuest, signInWithGoogle } from '../../auth/actions'
import { buildFormation, presetsFor } from '../../domain/formations'
import { Button } from '../../ui/Button'
import { Logo } from '../brand/Logo'
import { Pitch } from '../pitch/Pitch'
import { Token } from '../pitch/Token'
import type { Player, Slot } from '../../domain/types'
import { LegalFooter } from '../legal/LegalFooter'

/** Logo oficial de Google para el botón de acceso */
export function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}

// Jugadores de ejemplo para la pizarra animada de la portada
const DEMO_NAMES = ['Unai', 'Hugo', 'Iker', 'Marcos', 'Rubén', 'Pablo', 'Sergio', 'Dani', 'Leo', 'Álex', 'Mario']
const DEMO_PLAYERS: Player[] = DEMO_NAMES.map((name, i) => ({
  id: `demo${i}`,
  name,
  number: i + 1,
  position: i === 0 ? 'POR' : 'MED',
  role: '',
  status: 'ok',
  foot: null,
  notes: '',
  createdAt: null,
  updatedAt: null,
}))
const DEMO_SYSTEMS = ['4-3-3', '4-2-3-1', '3-5-2', '4-4-2']

/** Pizarra que va cambiando de sistema sola (sin animación si el usuario lo prefiere) */
function HeroBoard() {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setIndex((i) => (i + 1) % DEMO_SYSTEMS.length), 2600)
    return () => clearInterval(timer)
  }, [])
  const code = DEMO_SYSTEMS[index]
  const slots: Slot[] = buildFormation('f11', code).map((s, i) => ({ ...s, id: `h${i}`, playerId: `demo${i}` }))
  return (
    <div className="hero-board">
      <span className="hero-board__tag">{code}</span>
      <Pitch view="full" className="pitch--hero">
        {slots.map((slot, i) => (
          <Token
            key={slot.id}
            slot={slot}
            player={DEMO_PLAYERS[i]}
            shirt={i === 0 ? '#f2c200' : '#c8102e'}
            ink={i === 0 ? '#111' : '#fff'}
            captain={i === 4}
          />
        ))}
      </Pitch>
    </div>
  )
}

/** Portada para quien no ha iniciado sesión */
export function Landing() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const systemsCount = presetsFor('f11').length

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(authErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="landing">
      <header className="landing__top">
        <Logo />
        <Link to="/entrar" className="link-btn">
          Entrar
        </Link>
      </header>

      <main className="landing__main">
        <section className="landing__copy">
          <p className="landing__kicker">Para entrenadores de fútbol</p>
          <h1 className="landing__title">
            Tu pizarra, <span className="chalk">siempre</span> en el bolsillo.
          </h1>
          <p className="landing__lead">
            Entras, te sale el campo y arrastras a tus jugadores. Sin registrarte.
          </p>
          <div className="landing__cta">
            <Button
              variant="primary"
              size="lg"
              icon={<UserRound size={20} />}
              onClick={() => run(signInAsGuest)}
              disabled={busy}
              className="landing__go"
            >
              {busy ? 'Abriendo el campo…' : 'Entrar como invitado'}
            </Button>
          </div>
          <div className="landing__alt">
            <span>¿Ya tienes cuenta?</span>
            <button type="button" className="alt-btn" onClick={() => run(signInWithGoogle)} disabled={busy}>
              <GoogleIcon />
              Google
            </button>
            <Link className="alt-btn" to="/entrar">
              <Mail size={18} aria-hidden="true" />
              Email
            </Link>
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <p className="landing__legal">
            Al entrar aceptas los <Link to="/legal/terminos">Términos</Link> y la{' '}
            <Link to="/legal/privacidad">Política de privacidad</Link>. Gratis y sin publicidad. Si te gusta, creas la
            cuenta después y no pierdes nada.
          </p>
        </section>

        <section className="landing__visual" aria-label="Ejemplo de alineación">
          <HeroBoard />
        </section>
      </main>

      <section className="landing__facts" aria-label="Qué puedes hacer">
        <div className="fact">
          <span className="fact__num">01</span>
          <h2>Arrastra y suelta</h2>
          <p>Mueve a cualquiera por el campo y haz cambios con el banquillo con un solo gesto.</p>
        </div>
        <div className="fact">
          <span className="fact__num">02</span>
          <h2>{systemsCount} sistemas de F11</h2>
          <p>Del 4-3-3 al 3-4-2-1, más los tuyos propios con el nombre que quieras.</p>
        </div>
        <div className="fact">
          <span className="fact__num">03</span>
          <h2>F11, F8, F7 y sala</h2>
          <p>Cada equipo con su modalidad, y todos los equipos que lleves en la misma cuenta.</p>
        </div>
        <div className="fact">
          <span className="fact__num">04</span>
          <h2>Sin cobertura</h2>
          <p>En el campo funciona sin conexión y se sincroniza al volver.</p>
        </div>
      </section>

      <LegalFooter />
    </div>
  )
}
