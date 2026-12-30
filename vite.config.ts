import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Must match the GitHub Pages path: users' saved data depends on this URL.
  base: '/cadence/',
  plugins: [react(), tailwindcss()],
})
