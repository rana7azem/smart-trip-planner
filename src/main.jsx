import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import TripProvider from './context/TripProvider.jsx'
import SettingsProvider from './context/SettingsProvider.jsx'
import { worker } from './mocks/browser'

async function enableMocking() {
  return worker.start({
    onUnhandledRequest: 'bypass',
  })
}

enableMocking().then(() => {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <SettingsProvider>
        <TripProvider>
          <App />
        </TripProvider>
      </SettingsProvider>
    </StrictMode>
  )
})
