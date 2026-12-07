import { createContext, useContext } from 'react'

export const TripContext = createContext(null)

export function useTrip() {
  const context = useContext(TripContext)

  if (!context) {
    throw new Error('useTrip must be used within TripProvider')
  }

  return context
}
