import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './fonts'
import './index.css'

// Scroll reveals hide content until it is seen, so they only apply when scripts run.
document.documentElement.classList.add('js')

const container = document.getElementById('root')
if (!container) throw new Error('Root element is missing from index.html')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
