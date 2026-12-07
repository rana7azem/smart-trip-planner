const DRAG_DATA_TYPE = 'application/x-tripwise-activity'

// Store activity information when dragging starts
export function startActivityDrag(event, activityId, sourceDayId) {
  const dragData = {
    activityId,
    sourceDayId,
  }

  event.dataTransfer.effectAllowed = 'move'

  event.dataTransfer.setData(DRAG_DATA_TYPE, JSON.stringify(dragData))
}

// Allow dropping an activity
export function allowActivityDrop(event) {
  if (!event.dataTransfer.types.includes(DRAG_DATA_TYPE)) {
    return
  }

  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
}

// Read activity information when dropping
export function getDraggedActivity(event) {
  try {
    const rawData = event.dataTransfer.getData(DRAG_DATA_TYPE)

    if (!rawData) {
      return null
    }

    const data = JSON.parse(rawData)

    if (!data || typeof data.activityId !== 'string' || typeof data.sourceDayId !== 'string') {
      return null
    }

    return data
  } catch {
    return null
  }
}

// Calculate the final position of the moved activity
export function calculateDropIndex(activities, activityId, targetActivityId, insertAfter = false) {
  const remainingActivities = activities.filter((activity) => activity.id !== activityId)

  if (!targetActivityId) {
    return remainingActivities.length
  }

  const targetIndex = remainingActivities.findIndex((activity) => activity.id === targetActivityId)

  if (targetIndex === -1) {
    return remainingActivities.length
  }

  return insertAfter ? targetIndex + 1 : targetIndex
}
