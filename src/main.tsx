import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/literata'
import '@fontsource-variable/literata/wght-italic.css'
import '@fontsource/eb-garamond'
import '@fontsource/merriweather'
import '@fontsource/atkinson-hyperlegible'
import { App } from './App'
import { watchForUpdates } from './app/update'
import './index.css'

watchForUpdates()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
