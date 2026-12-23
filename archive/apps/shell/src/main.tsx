import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { configureSession } from '@portal/session'
import './index.css'
import App from './App.tsx'

configureSession({ authUrl: import.meta.env.VITE_AUTH_URL })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)