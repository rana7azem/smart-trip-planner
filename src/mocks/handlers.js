import { http, HttpResponse, delay } from 'msw'

import {
  getServerState,
  getServerVersion,
  updateServerState,
  resetServerState,
  failNextRequest,
  consumeFailure,
  getNetworkDelay,
} from './mockDatabase'

import { isValidStoredState } from '../utils/storage'

export const handlers = [
  // Get current trip data
  http.get('/api/trip', async () => {
    await delay(getNetworkDelay())

    return HttpResponse.json({
      state: getServerState(),
      version: getServerVersion(),
    })
  }),

  // Update trip data
  http.put('/api/trip', async ({ request }) => {
    await delay(getNetworkDelay())

    // Simulate a server failure
    if (consumeFailure()) {
      return HttpResponse.json(
        {
          message: 'Simulated server error. Please try again.',
        },
        {
          status: 500,
        }
      )
    }

    let body

    try {
      body = await request.json()
    } catch {
      return HttpResponse.json(
        {
          message: 'Invalid JSON request.',
        },
        {
          status: 400,
        }
      )
    }

    if (
      !body ||
      !isValidStoredState(body.state) ||
      !Number.isInteger(body.version) ||
      body.version < 1
    ) {
      return HttpResponse.json(
        {
          message: 'Invalid trip data or version.',
        },
        {
          status: 400,
        }
      )
    }

    // Detect version conflicts
    if (body.version !== getServerVersion()) {
      return HttpResponse.json(
        {
          message: 'Version conflict detected.',
          serverState: getServerState(),
          serverVersion: getServerVersion(),
        },
        {
          status: 409,
        }
      )
    }

    // Save the updated trip
    const result = updateServerState(body.state)

    return HttpResponse.json(result)
  }),

  // Simulate failure on the next update request
  http.post('/api/mock/fail-next', () => {
    failNextRequest()

    return HttpResponse.json({
      message: 'The next update request will fail.',
    })
  }),

  // Simulate an external server change
  http.post('/api/mock/conflict', () => {
    const serverState = getServerState()

    const updatedState = {
      ...serverState,
      trip: {
        ...serverState.trip,
        budget: serverState.trip.budget + 500,
      },
    }

    const result = updateServerState(updatedState)

    return HttpResponse.json({
      message: 'Server data changed externally.',
      ...result,
    })
  }),

  // Reset the mock database
  http.post('/api/mock/reset', () => {
    const state = resetServerState()

    return HttpResponse.json({
      message: 'Mock server reset successfully.',
      state,
      version: getServerVersion(),
    })
  }),
]
