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

    case 'ADD_ACTIVITY': {
      const { dayId, activity } = action.payload

      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) =>
            day.id === dayId && !day.archived
              ? {
                  ...day,
                  activities: [...day.activities, activity],
                  version: day.version + 1,
                  lastModifiedAt: activity.lastModifiedAt,
                }
              : day
          ),
        },
      }
    }

    case 'UPDATE_ACTIVITY': {
      const { dayId, activityId, updates, lastModifiedAt } = action.payload

      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) =>
            day.id === dayId &&
            !day.archived &&
            day.activities.some((activity) => activity.id === activityId)
              ? {
                  ...day,
                  version: day.version + 1,
                  lastModifiedAt,
                  activities: day.activities.map((activity) =>
                    activity.id === activityId
                      ? {
                          ...activity,
                          ...updates,
                          id: activity.id,
                          version: activity.version + 1,
                          lastModifiedAt,
                        }
                      : activity
                  ),
                }
              : day
          ),
        },
      }
    }

    case 'DELETE_ACTIVITY': {
      const { dayId, activityId, lastModifiedAt } = action.payload

      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) =>
            day.id === dayId &&
            !day.archived &&
            day.activities.some((activity) => activity.id === activityId)
              ? {
                  ...day,
                  version: day.version + 1,
                  lastModifiedAt,
                  activities: day.activities.filter((activity) => activity.id !== activityId),
                }
              : day
          ),
        },
      }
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
