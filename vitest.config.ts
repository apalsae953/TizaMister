import { defineConfig } from 'vitest/config'

// Las pruebas solo cubren la lógica pura (src/domain), no necesitan navegador
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
