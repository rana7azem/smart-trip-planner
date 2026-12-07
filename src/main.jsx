import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import TripProvider from './context/TripProvider.jsx'
import { worker } from './mocks/browser'

async function enableMocking() {
  return worker.start({
    onUnhandledRequest: 'bypass',
  })
}

async function bootstrap() {
  await enableMocking()

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <TripProvider>
        <App />
      </TripProvider>
    </StrictMode>
  )
}

bootstrap().catch((error) => {
  console.error('Failed to initialize the application:', error)

  document.getElementById('root').textContent = 'Unable to start Tripwise. Please refresh the page.'
})
