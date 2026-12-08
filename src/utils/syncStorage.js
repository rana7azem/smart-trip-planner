import { isValidStoredState } from './storage'

const SYNC_STORAGE_KEY = 'tripwise-sync-metadata'

function isValidVersion(version) {
  return Number.isInteger(version) && version >= 1
}

function isValidConflict(conflict) {
  return (
    conflict !== null &&
    typeof conflict === 'object' &&
    isValidStoredState(conflict.serverState) &&
    isValidVersion(conflict.serverVersion)
  )
}

export function loadSyncMetadata() {
  try {
    const raw = localStorage.getItem(SYNC_STORAGE_KEY)

    if (!raw) {
      return null
    }

    const metadata = JSON.parse(raw)

    if (
      !metadata ||
      !isValidVersion(metadata.serverVersion) ||
      !isValidStoredState(metadata.serverSnapshot)
    ) {
      return null
    }

    return {
      serverVersion: metadata.serverVersion,
      serverSnapshot: metadata.serverSnapshot,
      conflict: isValidConflict(metadata.conflict) ? metadata.conflict : null,
    }
  } catch (error) {
    console.warn('Unable to load synchronization metadata:', error)

    return null
  }
}

export function saveSyncMetadata(metadata) {
  try {
    if (
      !metadata ||
      !isValidVersion(metadata.serverVersion) ||
      !isValidStoredState(metadata.serverSnapshot)
    ) {
      return
    }

    localStorage.setItem(
      SYNC_STORAGE_KEY,
      JSON.stringify({
        serverVersion: metadata.serverVersion,
        serverSnapshot: metadata.serverSnapshot,
        conflict: isValidConflict(metadata.conflict) ? metadata.conflict : null,
      })
    )
  } catch (error) {
    console.warn('Unable to save synchronization metadata:', error)
  }
}
