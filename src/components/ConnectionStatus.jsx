import useOnlineStatus from '../hooks/useOnlineStatus'

export default function ConnectionStatus() {
  const isOnline = useOnlineStatus()

  return (
    <div role="status" aria-live="polite" aria-atomic="true">
      <div
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${
          isOnline
            ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-2.5 w-2.5 rounded-full ${
            isOnline ? 'bg-green-600 dark:bg-green-400' : 'bg-amber-600 dark:bg-amber-400'
          }`}
        />

        {isOnline ? 'Online' : 'Offline'}
      </div>

      {!isOnline && (
        <p className="mt-2 max-w-xs text-xs text-amber-800 dark:text-amber-300">
          You are offline. You can continue planning your trip locally.
        </p>
      )}
    </div>
  )
}
