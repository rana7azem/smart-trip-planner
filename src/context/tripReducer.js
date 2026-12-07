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

    // Move or reorder an activity
    case 'MOVE_ACTIVITY': {
      const { activityId, sourceDayId, targetDayId, targetIndex, lastModifiedAt } = action.payload

      const sourceDay = state.trip.days.find((day) => day.id === sourceDayId && !day.archived)

      const targetDay = state.trip.days.find((day) => day.id === targetDayId && !day.archived)

      // Validate the source and destination
      if (!sourceDay || !targetDay) {
        return state
      }

      const sourceIndex = sourceDay.activities.findIndex((activity) => activity.id === activityId)

      if (sourceIndex === -1) {
        return state
      }

      const activity = sourceDay.activities[sourceIndex]

      // Create an updated version of the activity
      const movedActivity = {
        ...activity,
        version: activity.version + 1,
        lastModifiedAt,
      }

      // Reorder inside the same day
      if (sourceDayId === targetDayId) {
        const activities = [...sourceDay.activities]

        activities.splice(sourceIndex, 1)

        const insertIndex = Number.isInteger(targetIndex)
          ? Math.max(0, Math.min(targetIndex, activities.length))
          : activities.length

        if (sourceIndex === insertIndex) {
          return state
        }

        activities.splice(insertIndex, 0, movedActivity)

        return {
          ...state,
          trip: {
            ...state.trip,
            days: state.trip.days.map((day) =>
              day.id === sourceDayId
                ? {
                    ...day,
                    activities,
                    version: day.version + 1,
                    lastModifiedAt,
                  }
                : day
            ),
          },
        }
      }

      // Move to another day
      const targetActivities = [...targetDay.activities]

      const insertIndex = Number.isInteger(targetIndex)
        ? Math.max(0, Math.min(targetIndex, targetActivities.length))
        : targetActivities.length

      targetActivities.splice(insertIndex, 0, movedActivity)

      return {
        ...state,
        trip: {
          ...state.trip,
          days: state.trip.days.map((day) => {
            // Remove activity from source day
            if (day.id === sourceDayId) {
              return {
                ...day,
                activities: day.activities.filter((item) => item.id !== activityId),
                version: day.version + 1,
                lastModifiedAt,
              }
            }

            // Insert activity into target day
            if (day.id === targetDayId) {
              return {
                ...day,
                activities: targetActivities,
                version: day.version + 1,
                lastModifiedAt,
              }
            }

            return day
          }),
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
