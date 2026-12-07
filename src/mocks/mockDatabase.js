import { initialState } from '../context/initialState'
import { isValidStoredState } from '../utils/storage'

const MOCK_SERVER_STORAGE_KEY = 'tripwise-mock-server'

function loadServerData() {
  try {
    const storedData = localStorage.getItem(MOCK_SERVER_STORAGE_KEY)

    if (storedData) {
      const parsedData = JSON.parse(storedData)

      if (
        isValidStoredState(parsedData?.state) &&
        Number.isInteger(parsedData.version) &&
        parsedData.version >= 1
      ) {
        return parsedData
      }
    }
  } catch (error) {
    console.warn('Failed to load mock server data:', error)
  }

  return {
    state: structuredClone(initialState),
    version: 1,
  }
}

const savedServerData = loadServerData()

let serverState = structuredClone(savedServerData.state)

let serverVersion = savedServerData.version

let shouldFailNextRequest = false

let networkDelay = 800

function saveServerData() {
  try {
    localStorage.setItem(
      MOCK_SERVER_STORAGE_KEY,
      JSON.stringify({
        state: serverState,
        version: serverVersion,
      })
    )
  } catch (error) {
    console.warn('Failed to save mock server data:', error)
  }
}

export function getServerState() {
  return structuredClone(serverState)
}

export function getServerVersion() {
  return serverVersion
}

export function updateServerState(newState) {
  serverState = structuredClone(newState)

  serverVersion += 1

  saveServerData()

  return {
    state: getServerState(),
    version: serverVersion,
  }
}

export function resetServerState() {
  serverState = structuredClone(initialState)

  serverVersion = 1
  shouldFailNextRequest = false
  networkDelay = 800

  saveServerData()

  return getServerState()
}

export function failNextRequest() {
  shouldFailNextRequest = true
}

export function consumeFailure() {
  const shouldFail = shouldFailNextRequest

  shouldFailNextRequest = false

  return shouldFail
}

export function getNetworkDelay() {
  return networkDelay
}

export function setNetworkDelay(delay) {
  if (Number.isFinite(delay) && delay >= 0) {
    networkDelay = delay
  }
}
