const STORAGE_KEY = 'tripwise-app-state'
const STORAGE_VERSION = 1

function isValidActivity(activity) {
  return (
    activity !== null &&
    typeof activity === 'object' &&
    typeof activity.id === 'string' &&
    typeof activity.title === 'string' &&
    typeof activity.notes === 'string' &&
    Number.isInteger(activity.duration) &&
    activity.duration > 0 &&
    Number.isFinite(activity.cost) &&
    activity.cost >= 0 &&
    Array.isArray(activity.tags) &&
    activity.tags.every((tag) => typeof tag === 'string')
  )
}

function isValidDay(day) {
  return (
    day !== null &&
    typeof day === 'object' &&
    typeof day.id === 'string' &&
    typeof day.title === 'string' &&
    typeof day.archived === 'boolean' &&
    Array.isArray(day.activities) &&
    day.activities.every(isValidActivity)
  )
}

export function isValidStoredState(state) {
  if (!state || typeof state !== 'object') {
    return false
  }

  const trip = state.trip

  if (!trip || typeof trip !== 'object') {
    return false
  }

  return (
    typeof trip.title === 'string' &&
    Number.isFinite(trip.budget) &&
    trip.budget >= 0 &&
    Array.isArray(trip.days) &&
    trip.days.every(isValidDay) &&
    trip.days.some((day) => day.id === 'day-0' && !day.archived)
  )
}

export function saveState(state) {
  try {
    if (!isValidStoredState(state)) {
      return false
    }

    const data = {
      version: STORAGE_VERSION,
      savedAt: new Date().toISOString(),
      state,
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))

    return true
  } catch (error) {
    console.error('Failed to save trip data:', error)

    return false
  }
}

export function loadState(fallbackState) {
  try {
    const storedData = localStorage.getItem(STORAGE_KEY)

    if (!storedData) {
      return fallbackState
    }

    const data = JSON.parse(storedData)

    if (!data || data.version !== STORAGE_VERSION || !isValidStoredState(data.state)) {
      return fallbackState
    }

    return data.state
  } catch (error) {
    console.error('Failed to load trip data:', error)

    return fallbackState
  }
}

export function clearStoredState() {
  try {
    localStorage.removeItem(STORAGE_KEY)

    return true
  } catch (error) {
    console.error('Failed to clear trip data:', error)

    return false
  }
}
