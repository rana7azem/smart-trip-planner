const API_BASE_URL = '/api'

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message)

    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      data?.message || 'Something went wrong. Please try again.',
      response.status,
      data
    )
  }

  return data
}

// Get trip data from the server
export function fetchTrip() {
  return request('/trip', {
    method: 'GET',
  })
}

// Update trip data on the server
export function updateTrip(state, version) {
  return request('/trip', {
    method: 'PUT',
    body: JSON.stringify({
      state,
      version,
    }),
  })
}

// Simulate a failed update request
export function simulateFailure() {
  return request('/mock/fail-next', {
    method: 'POST',
  })
}

// Simulate a server version conflict
export function simulateConflict() {
  return request('/mock/conflict', {
    method: 'POST',
  })
}

// Reset the mock server
export function resetMockServer() {
  return request('/mock/reset', {
    method: 'POST',
  })
}
