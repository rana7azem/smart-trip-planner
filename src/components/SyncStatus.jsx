const statusConfig = {
  idle: {
    label: 'Ready',
    icon: '●',
    className: 'bg-slate-100 text-slate-700',
  },

  loading: {
    label: 'Loading trip...',
    icon: '↻',
    className: 'bg-blue-100 text-blue-700',
  },

  saving: {
    label: 'Saving changes...',
    icon: '↻',
    className: 'bg-blue-100 text-blue-700',
  },

  synced: {
    label: 'All changes synced',
    icon: '✓',
    className: 'bg-green-100 text-green-700',
  },

  offline: {
    label: 'Offline — Saved locally',
    icon: '●',
    className: 'bg-amber-100 text-amber-800',
  },

  error: {
    label: 'Synchronization failed',
    icon: '!',
    className: 'bg-red-100 text-red-700',
  },

  conflict: {
    label: 'Version conflict detected',
    icon: '⚠',
    className: 'bg-orange-100 text-orange-800',
  },
}

export default function SyncStatus({ status = 'idle', error = '', pendingCount = 0, onRetry }) {
  const config = statusConfig[status] || statusConfig.idle

  const isBusy = status === 'loading' || status === 'saving'

  return (
    <div className="flex flex-col items-start gap-2">
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="flex flex-wrap items-center gap-2"
      >
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${config.className}`}
        >
          <span aria-hidden="true" className={isBusy ? 'animate-spin' : ''}>
            {config.icon}
          </span>

          {config.label}
        </span>

        {pendingCount > 0 && (
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
            {pendingCount} {pendingCount === 1 ? 'change' : 'changes'} pending
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="max-w-sm text-sm text-red-700">
          {error}
        </p>
      )}

      {status === 'error' && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Retry
        </button>
      )}
    </div>
  )
}
