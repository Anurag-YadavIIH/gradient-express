import '@fontsource/hind/400.css'
import '@fontsource/hind/600.css'
import '@fontsource/khand/600.css'
import '@fontsource/khand/700.css'
import './styles.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
}
