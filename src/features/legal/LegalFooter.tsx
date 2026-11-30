import { Link } from 'react-router-dom'
import { APP_NAME } from '../../config/app'

export function LegalFooter() {
  return (
    <footer className="legal-footer">
      <nav className="legal-links" aria-label="Información legal">
        <Link to="/legal/privacidad">Privacidad</Link>
        <Link to="/legal/terminos">Términos</Link>
        <Link to="/legal/aviso-legal">Aviso legal</Link>
        <Link to="/legal/almacenamiento">Cookies y almacenamiento</Link>
      </nav>
      <p className="muted">
        © {new Date().getFullYear()} {APP_NAME}
      </p>
    </footer>
  )
}
