import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { installRequiredFields } from './lib/requiredFields'
import './styles.css'

installRequiredFields()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Production only — Vite HMR fights a caching SW in dev.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
