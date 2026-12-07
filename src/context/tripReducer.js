export function tripReducer(state, action) {
  switch (action.type) {
    case 'ADD_DAY':
      return {
        ...state,
        trip: {
          ...state.trip,
          days: [...state.trip.days, action.payload],
        },
      }

    case 'RENAME_DAY':
      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) =>
            day.id === action.payload.id
              ? {
                  ...day,
                  title: action.payload.title,
                  version: day.version + 1,
                  lastModifiedAt: action.payload.lastModifiedAt,
                }
              : day
          ),
        },
      }

    case 'ARCHIVE_DAY':
      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) =>
            day.id === action.payload.id && day.id !== 'day-0'
              ? {
                  ...day,
                  archived: true,
                  version: day.version + 1,
                  lastModifiedAt: action.payload.lastModifiedAt,
                }
              : day
          ),
        },
      }

    case 'SET_BUDGET':
      return {
        ...state,
        trip: {
          ...state.trip,
          budget: action.payload,
        },
      }

    case 'SET_CURRENCY':
      return {
        ...state,
        trip: {
          ...state.trip,
          currency: action.payload,
        },
      }

    default:
      return state
  }
}
