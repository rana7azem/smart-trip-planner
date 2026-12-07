export const ACTIVITY_TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel']

export function validateActivity(activity) {
  const errors = {}

  if (!activity.title.trim()) {
    errors.title = 'Activity title is required.'
  } else if (activity.title.trim().length > 100) {
    errors.title = 'Title cannot exceed 100 characters.'
  }

  if (
    activity.duration === '' ||
    !Number.isFinite(Number(activity.duration)) ||
    Number(activity.duration) <= 0 ||
    !Number.isInteger(Number(activity.duration))
  ) {
    errors.duration = 'Enter a positive whole number of minutes.'
  }

  if (
    activity.cost === '' ||
    !Number.isFinite(Number(activity.cost)) ||
    Number(activity.cost) < 0
  ) {
    errors.cost = 'Cost must be zero or greater.'
  }

  if (activity.tags.length === 0) {
    errors.tags = 'Select at least one category.'
  }

  return errors
}
