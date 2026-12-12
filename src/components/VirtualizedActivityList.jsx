
import { useCallback, useRef, useState } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'

const VIRTUALIZATION_THRESHOLD = 20

function VirtualActivityRows({ activities, renderActivity, dayTitle }) {
  const scrollRef = useRef(null)

  const getItemKey = useCallback(
    (index) => activities[index].id,
    [activities]
  )

  // TanStack Virtual manages the visible range and dynamic row sizes.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: activities.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 340,
    getItemKey,
    overscan: 4,
    gap: 12,
  })

  const virtualItems = virtualizer.getVirtualItems()

  return (
    <div
      ref={scrollRef}
      role="region"
      aria-label={`${dayTitle} scrollable activities`}
      tabIndex={0}
      className="max-h-[600px] overflow-y-auto rounded-xl pr-1 focus-visible:outline-2 focus-visible:outline-teal-600 dark:focus-visible:outline-teal-400"
    >
      <div
        role="list"
        aria-label={`Activities in ${dayTitle}`}
        className="relative w-full"
        style={{
          height: `${virtualizer.getTotalSize()}px`,
        }}
      >
        {virtualItems.map((virtualItem) => {
          const activity = activities[virtualItem.index]

          return (
            <div
              key={virtualItem.key}
              ref={virtualizer.measureElement}
              data-index={virtualItem.index}
              role="listitem"
              aria-posinset={virtualItem.index + 1}
              aria-setsize={activities.length}
              className="absolute left-0 top-0 w-full"
              style={{
                transform: `translateY(${virtualItem.start}px)`,
              }}
            >
              {renderActivity(activity)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function VirtualizedActivityList({
  activities,
  renderActivity,
  dayTitle,
}) {
  const [showAll, setShowAll] = useState(false)

  const shouldVirtualize =
    activities.length > VIRTUALIZATION_THRESHOLD

  if (!shouldVirtualize) {
    return (
      <div className="space-y-3">
        {activities.map((activity) => (
          <div key={activity.id}>
            {renderActivity(activity)}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
        <p
          role="status"
          className="text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {activities.length} activities available
        </p>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {showAll
            ? 'Full list mode is enabled.'
            : 'Optimized scrolling is enabled.'}
        </p>

        <button
          type="button"
          onClick={() => setShowAll((previous) => !previous)}
          aria-pressed={showAll}
          className="w-full rounded-lg border border-teal-600 px-3 py-2 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-teal-600 dark:border-teal-500 dark:text-teal-300 dark:hover:bg-teal-900/40"
        >
          {showAll
            ? 'Enable optimized scrolling'
            : 'Show all activities'}
        </button>

        {!showAll && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Use full list mode for unrestricted keyboard navigation
            and long-distance drag and drop.
          </p>
        )}
      </div>

      {showAll ? (
        <div
          role="list"
          aria-label={`Activities in ${dayTitle}`}
          className="space-y-3"
        >
          {activities.map((activity) => (
            <div key={activity.id} role="listitem">
              {renderActivity(activity)}
            </div>
          ))}
        </div>
      ) : (
        <VirtualActivityRows
          activities={activities}
          renderActivity={renderActivity}
          dayTitle={dayTitle}
        />
      )}
    </div>
  )
}
