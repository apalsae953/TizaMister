import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Tipografías autoalojadas (sin peticiones a Google Fonts, mejor para el RGPD)
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import '@fontsource/barlow/600.css'
import '@fontsource/barlow-condensed/500.css'
import '@fontsource/barlow-condensed/600.css'
import '@fontsource/barlow-condensed/700.css'

import './styles/tokens.css'
import './styles/base.css'
import './styles/ui.css'
import './styles/app.css'
import './styles/pitch.css'
import './styles/editor.css'
import './styles/pages.css'

import './lib/install'
import { setupPwa } from './lib/pwa'
import { initTheme } from './lib/theme'
import { App } from './App'

initTheme()
setupPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
