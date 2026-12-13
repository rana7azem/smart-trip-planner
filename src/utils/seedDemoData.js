
import { initialState } from '../context/initialState'

import {
  getServerState,
  getServerVersion,
  updateServerState,
} from '../mocks/mockDatabase'

import { loadMutationQueue } from './mutationQueue'
import { loadState, isValidStoredState } from './storage'
import { loadSyncMetadata } from './syncStorage'

const DEMO_DAY_COUNT = 10
const ACTIVITIES_PER_DAY = 60

const DEMO_DAY_PREFIX = 'demo-day-'

const templates = [
  {
    title: 'Visit the Egyptian Museum',
    notes: 'Explore ancient Egyptian artifacts and exhibitions.',
    duration: 120,
    cost: 250,
    tag: 'Sightseeing',
  },
  {
    title: 'Nile River Cruise',
    notes: 'Enjoy a relaxing cruise along the Nile.',
    duration: 90,
    cost: 600,
    tag: 'Sightseeing',
  },
  {
    title: 'Traditional Egyptian Lunch',
    notes: 'Enjoy authentic Egyptian cuisine.',
    duration: 60,
    cost: 180,
    tag: 'Food',
  },
  {
    title: 'Hotel Check-in',
    notes: 'Check in and organize your accommodation.',
    duration: 30,
    cost: 1200,
    tag: 'Hotel',
  },
  {
    title: 'Airport Transfer',
    notes: 'Travel comfortably to your destination.',
    duration: 45,
    cost: 300,
    tag: 'Transit',
  },
  {
    title: 'Visit the Pyramids',
    notes: 'Explore the Giza pyramids and surrounding area.',
    duration: 180,
    cost: 700,
    tag: 'Sightseeing',
  },
  {
    title: 'Coffee Break',
    notes: 'Relax and enjoy a local coffee shop.',
    duration: 30,
    cost: 100,
    tag: 'Food',
  },
  {
    title: 'Explore Khan El Khalili',
    notes: 'Discover traditional markets and local shops.',
    duration: 120,
    cost: 200,
    tag: 'Sightseeing',
  },
  {
    title: 'Dinner Reservation',
    notes: 'Enjoy dinner at a local restaurant.',
    duration: 90,
    cost: 350,
    tag: 'Food',
  },
  {
    title: 'Hotel Breakfast',
    notes: 'Start the day with breakfast at the hotel.',
    duration: 45,
    cost: 150,
    tag: 'Hotel',
  },
]

function isSameState(first, second) {
  return JSON.stringify(first) === JSON.stringify(second)
}

function generateActivities(dayNumber, createdAt) {
  return Array.from(
    { length: ACTIVITIES_PER_DAY },
    (_, index) => {
      const activityNumber = index + 1

      const template = templates[
        index % templates.length
      ]

      return {
        id: `demo-activity-${dayNumber}-${activityNumber}`,

        title: `${template.title} ${activityNumber}`,

        notes: template.notes,

        duration:
          template.duration + (index % 4) * 5,

        cost:
          template.cost + (index % 5) * 20,

        tags: [template.tag],

        version: 1,

        lastModifiedAt: createdAt,
      }
    }
  )
}

export function seedDemoData() {
  if (!navigator.onLine) {
    throw new Error(
      'Reconnect to the internet before generating demo data.'
    )
  }

  const queue = loadMutationQueue()

  if (queue.length > 0) {
    throw new Error(
      'Pending mutations detected. Synchronize your trip first.'
    )
  }

  const localState = loadState(initialState)

  const serverState = getServerState()

  const serverVersion = getServerVersion()

  const metadata = loadSyncMetadata()

  if (!isValidStoredState(localState)) {
    throw new Error('Invalid local trip data.')
  }

  if (!isSameState(localState, serverState)) {
    throw new Error(
      'Local and server data do not match. Wait until synchronization finishes.'
    )
  }

  if (
    metadata &&
    (
      metadata.serverVersion !== serverVersion ||
      !isSameState(metadata.serverSnapshot, serverState)
    )
  ) {
    throw new Error(
      'Synchronization metadata is outdated. Reload and try again.'
    )
  }

  const createdAt = new Date().toISOString()

  // Preserve original days and remove previously generated demo days.
  const originalDays = serverState.trip.days.filter(
    (day) => !day.id.startsWith(DEMO_DAY_PREFIX)
  )

  const demoDays = Array.from(
    { length: DEMO_DAY_COUNT },
    (_, index) => {
      const dayNumber = index + 1

      return {
        id: `${DEMO_DAY_PREFIX}${dayNumber}`,

        title: `Demo Day ${dayNumber}`,

        archived: false,

        version: 1,

        lastModifiedAt: createdAt,

        activities: generateActivities(
          dayNumber,
          createdAt
        ),
      }
    }
  )

  const seededState = {
    ...serverState,

    trip: {
      ...serverState.trip,

      budget: 50000,

      days: [
        ...originalDays,
        ...demoDays,
      ],
    },
  }

  if (!isValidStoredState(seededState)) {
    throw new Error('Generated trip data is invalid.')
  }

  // Update the mock server and persist its new version.
  const result = updateServerState(seededState)

  const totalActivities = seededState.trip.days.reduce(
    (total, day) => total + day.activities.length,
    0
  )

  return {
    success: true,
    daysAdded: DEMO_DAY_COUNT,
    activitiesAdded:
      DEMO_DAY_COUNT * ACTIVITIES_PER_DAY,
    totalActivities,
    serverVersion: result.version,
  }
}
