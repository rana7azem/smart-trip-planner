export function filterActivities(activities, query, selectedTags) {
  const normalizedQuery = query.trim().toLowerCase()

  return activities.filter((activity) => {
    const matchesSearch =
      activity.title.toLowerCase().includes(normalizedQuery) ||
      (activity.notes ?? '').toLowerCase().includes(normalizedQuery)

    const matchesTags =
      selectedTags.length === 0 || selectedTags.some((tag) => activity.tags.includes(tag))

    return matchesSearch && matchesTags
  })
}
