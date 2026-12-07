import { useEffect, useMemo, useReducer } from 'react'
import { TripContext } from './TripContext'
import { initialState } from './initialState'

import { historyReducer, createHistoryState } from './historyReducer'

import { loadState, saveState } from '../utils/storage'

function initializeHistory(defaultState) {
  const savedState = loadState(defaultState)

  return createHistoryState(savedState)
}

export default function TripProvider({ children }) {
  const [history, dispatch] = useReducer(historyReducer, initialState, initializeHistory)

  const state = history.present

  const canUndo = history.past.length > 0
  const canRedo = history.future.length > 0

  // Automatically save the current state
  useEffect(() => {
    saveState(state)
  }, [state])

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
