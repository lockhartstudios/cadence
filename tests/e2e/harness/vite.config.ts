import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  build: { outDir: '../../../dist-harness', emptyOutDir: true },
  preview: { port: 4174, strictPort: true },
})
