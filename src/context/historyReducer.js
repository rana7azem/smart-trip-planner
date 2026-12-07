import { tripReducer } from './tripReducer'

const HISTORY_LIMIT = 50

export function createHistoryState(initialState) {
  return {
    past: [],
    present: initialState,
    future: [],
  }
}

export function historyReducer(history, action) {
  const { past, present, future } = history

  switch (action.type) {
    case 'ROLLBACK_HISTORY': {
      return action.payload.history
    }

    case 'REPLACE_STATE': {
      return createHistoryState(action.payload.state)
    }

    case 'UNDO': {
      if (past.length === 0) {
        return history
      }

      const previousState = past[past.length - 1]

      return {
        past: past.slice(0, -1),
        present: previousState,
        future: [present, ...future],
      }
    }

    case 'REDO': {
      if (future.length === 0) {
        return history
      }

      const nextState = future[0]

      return {
        past: [...past, present].slice(-HISTORY_LIMIT),
        present: nextState,
        future: future.slice(1),
      }
    }

    default: {
      const nextState = tripReducer(present, action)

      if (nextState === present) {
        return history
      }

      return {
        past: [...past, present].slice(-HISTORY_LIMIT),
        present: nextState,
        future: [],
      }
    }
  }
}
