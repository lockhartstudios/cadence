import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Must match the GitHub Pages path: users' saved data depends on this URL.
  base: '/cadence/',
  plugins: [react(), tailwindcss()],
  // Loaded on demand by the parsers; listed so the dev server does not reload when they first appear.
  optimizeDeps: { include: ['jszip', 'pdfjs-dist/legacy/build/pdf.mjs'] },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
