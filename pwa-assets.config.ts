import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Genera los iconos de la PWA (Android, iOS y favicon) a partir de public/favicon.svg
// El fondo es el mismo verde pizarra del icono, para que no se note ningún borde
const BOARD = '#0f1d17'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.18, resizeOptions: { background: BOARD } },
    apple: { ...minimal2023Preset.apple, padding: 0.12, resizeOptions: { background: BOARD } },
  },
  images: ['public/favicon.svg'],
})
