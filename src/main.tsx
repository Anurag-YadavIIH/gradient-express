import '@fontsource/hind/latin-400.css'
import '@fontsource/hind/latin-600.css'
import '@fontsource/khand/latin-600.css'
import '@fontsource/khand/latin-700.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
