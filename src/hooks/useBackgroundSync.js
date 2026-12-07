import { useEffect, useRef } from 'react'

const DEFAULT_SYNC_INTERVAL = 10000

export default function useBackgroundSync({
  enabled = true,
  interval = DEFAULT_SYNC_INTERVAL,
  onSync,
}) {
  const isRunningRef = useRef(false)
  const onSyncRef = useRef(onSync)

  useEffect(() => {
    onSyncRef.current = onSync
  }, [onSync])

  useEffect(() => {
    if (!enabled) {
      return
    }

    let isCancelled = false

    async function runSync() {
      if (
        isCancelled ||
        isRunningRef.current ||
        !navigator.onLine ||
        typeof onSyncRef.current !== 'function'
      ) {
        return
      }

      isRunningRef.current = true

      try {
        await onSyncRef.current()
      } catch (error) {
        console.warn('Background synchronization failed:', error)
      } finally {
        isRunningRef.current = false
      }
    }

    const timerId = window.setInterval(runSync, interval)

    return () => {
      isCancelled = true
      window.clearInterval(timerId)
    }
  }, [enabled, interval])
}
