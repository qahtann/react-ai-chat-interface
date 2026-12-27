import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/App'
import { applyTheme } from '@/lib/theme'
import { loadSettings } from '@/lib/storage'
import '@/index.css'

applyTheme(loadSettings().theme)

const root = document.getElementById('root')
if (!root) {
  throw new Error('Root element #root was not found')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
