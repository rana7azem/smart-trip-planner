import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  test: {
    environment: 'jsdom',

    globals: false,

    setupFiles: ['./src/tests/setup.js'],

    include: ['src/tests/**/*.{test,spec}.{js,jsx}'],

    clearMocks: true,

    restoreMocks: true,

    coverage: {
      provider: 'v8',

      reporter: ['text', 'html', 'json-summary'],

      reportsDirectory: './coverage',

      include: ['src/**/*.{js,jsx}'],

      exclude: ['src/tests/**'],
    },
  },
})
