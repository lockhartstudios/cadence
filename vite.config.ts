import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// Must match the GitHub Pages path: users' saved data depends on this URL.
const base = '/cadence/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // The reader chooses when to update, so a new version never interrupts a book.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: base,
        name: 'Cadence',
        short_name: 'Cadence',
        description: 'A speed reader that shows one word at a time.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#000000',
        theme_color: '#000000',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Everything needed to add and read any book without a connection.
        globPatterns: [
          '**/*.{html,css,js,mjs}',
          'icon-192.png',
          'apple-touch-icon.png',
          'assets/*-{latin,latin-ext,extra}-*.woff2',
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024, // the PDF worker is large
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  // Loaded on demand by the parsers; listed so the dev server does not reload when they first appear.
  optimizeDeps: { include: ['jszip', 'pdfjs-dist/legacy/build/pdf.mjs'] },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
