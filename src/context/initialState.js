export const initialState = {
  trip: {
    id: 'trip-1',
    title: 'My Cairo Trip',
    budget: 5000,
    currency: 'EGP',

    days: [
      {
        id: 'day-0',
        title: 'Unscheduled Ideas',
        archived: false,
        version: 1,
        lastModifiedAt: '2026-12-07T00:00:00.000Z',

        activities: [
          {
            id: 'activity-1',
            title: 'Nile Cruise',
            notes: 'Enjoy a sunset cruise on the Nile.',
            duration: 90,
            cost: 600,
            tags: ['Sightseeing'],
            version: 1,
            lastModifiedAt: '2026-12-07T00:00:00.000Z',
          },
        ],
      },

      {
        id: 'day-1',
        title: 'Day 1 - Arrival',
        archived: false,
        version: 1,
        lastModifiedAt: '2026-12-07T00:00:00.000Z',

        activities: [
          {
            id: 'activity-2',
            title: 'Airport Transfer',
            notes: 'Travel from Cairo Airport to the hotel.',
            duration: 60,
            cost: 350,
            tags: ['Transit'],
            version: 1,
            lastModifiedAt: '2026-12-07T00:00:00.000Z',
          },

          {
            id: 'activity-3',
            title: 'Hotel Check-in',
            notes: 'Check in and unpack luggage.',
            duration: 30,
            cost: 1500,
            tags: ['Hotel'],
            version: 1,
            lastModifiedAt: '2026-12-07T00:00:00.000Z',
          },
        ],
      },

      {
        id: 'day-2',
        title: 'Day 2 - Explore Cairo',
        archived: false,
        version: 1,
        lastModifiedAt: '2026-12-07T00:00:00.000Z',

        activities: [
          {
            id: 'activity-4',
            title: 'Visit the Pyramids',
            notes: 'Explore the Giza pyramids.',
            duration: 180,
            cost: 700,
            tags: ['Sightseeing'],
            version: 1,
            lastModifiedAt: '2026-12-07T00:00:00.000Z',
          },

          {
            id: 'activity-5',
            title: 'Lunch in Giza',
            notes: 'Try traditional Egyptian food.',
            duration: 60,
            cost: 250,
            tags: ['Food'],
            version: 1,
            lastModifiedAt: '2026-12-07T00:00:00.000Z',
          },
        ],
      },
    ],
  },
}
