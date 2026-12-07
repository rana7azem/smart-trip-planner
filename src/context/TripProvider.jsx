import { useReducer, useMemo } from 'react'
import { TripContext } from './TripContext'
import { initialState } from './initialState'
import { historyReducer, createHistoryState } from './historyReducer'

export default function TripProvider({ children }) {
  const [history, dispatch] = useReducer(historyReducer, initialState, createHistoryState)

  const state = history.present

  const canUndo = history.past.length > 0
  const canRedo = history.future.length > 0

  const value = useMemo(
    () => ({
      state,
      dispatch,
      canUndo,
      canRedo,
    }),
    [state, dispatch, canUndo, canRedo]
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}
