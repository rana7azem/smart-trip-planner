import { useMemo, useReducer } from 'react'
import { TripContext } from './TripContext'
import { tripReducer } from './tripReducer'
import { initialState } from './initialState'

export default function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialState)

  const value = useMemo(
    () => ({
      state,
      dispatch,
    }),
    [state, dispatch]
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}
