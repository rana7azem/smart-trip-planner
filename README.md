# Tripwise – Smart Trip & Itinerary Planner

**SW302 – User Interface Development**  
**Assignment 3**

## Project Overview

Tripwise is an offline-first travel planning application built with React. It helps users organize their trips, manage daily itineraries, track estimated expenses, and monitor their schedules through a simple and interactive interface.

The application provides real-time budget and schedule calculations, drag-and-drop activity management, search and category filtering, undo/redo functionality, and synchronization between local data and a simulated server.

Tripwise is designed to remain usable when the internet connection is unavailable, preserving local changes and synchronizing them when connectivity is restored.

## Features

### 1. Trip and Itinerary Management
- Add, rename, and archive itinerary days.
- Add, view, edit, and delete activities.
- Move activities between different days.
- Reorder activities using drag-and-drop.
- Organize activities using category tags:
  - Transit
  - Food
  - Sightseeing
  - Hotel

### 2. Budget and Schedule Management
- Set and update the total trip budget.
- Calculate the estimated cost of each day and the entire trip.
- Display the remaining budget and percentage of budget used.
- Calculate the total duration of scheduled activities.
- Display an overpacked-day warning when a day's scheduled duration exceeds 12 hours.
- Support different display currencies.

### 3. Search and Filtering
- Search activities by title or notes.
- Filter activities using category tags.
- Synchronize search queries and selected filters with URL parameters.
- Preserve active filters when refreshing or sharing the URL.

### 4. Undo and Redo
- Support multiple levels of undo and redo.
- Maintain a history of previous itinerary states.
- Support keyboard shortcuts:
  - Ctrl/Cmd + Z: Undo.
  - Ctrl/Cmd + Y: Redo.

### 5. Offline Support and Synchronization
- Save trip information in browser local storage.
- Continue editing the itinerary while offline.
- Maintain a queue of pending changes.
- Automatically synchronize pending changes after reconnecting.
- Periodically check for external server changes.
- Detect synchronization conflicts.
- Allow users to keep their local changes or accept the server version.

### 6. User Interface and Accessibility
- Responsive interface for different screen sizes.
- Light and dark themes.
- Keyboard-accessible controls.
- Skip-to-main-content navigation.
- Accessible labels and semantic HTML.
- Loading and error states.
- Confirmation before destructive actions.
- Optimized activity rendering for large itineraries.

## Technologies Used

| Technology | Purpose |
|---|---|
| React 19 | Building the user interface |
| Vite | Development server and production build |
| JavaScript | Application logic |
| Tailwind CSS 4 | Styling and responsive design |
| React Context API | Sharing application state |
| useReducer | Managing trip and history state |
| Local Storage | Persistent local data |
| Mock Service Worker (MSW) | Simulating server requests and failures |
| TanStack Virtual | Optimized rendering of large activity lists |
| Vitest | Unit and integration testing |
| React Testing Library | Testing React components |
| ESLint | Code quality and linting |
| Prettier | Code formatting |

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

1. Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
```

2. Navigate to the project directory:

```bash
cd smart-trip-planner
```

3. Install the dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the local URL displayed in the terminal to access Tripwise.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Creates the production build |
| `npm run preview` | Previews the production build |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs all tests |
| `npm run test:watch` | Runs tests in watch mode |
| `npm run test:coverage` | Generates test coverage |
| `npm run format` | Formats project files |
| `npm run format:check` | Checks code formatting |

## Project Structure

```text
smart-trip-planner/
│
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   ├── mockServiceWorker.js
│   └── robots.txt
│
├── src/
│   ├── components/
│   │   ├── Header.jsx
│   │   ├── Toolbar.jsx
│   │   ├── ItineraryBoard.jsx
│   │   ├── DayColumn.jsx
│   │   ├── ActivityCard.jsx
│   │   ├── ActivityDetailModal.jsx
│   │   ├── BudgetSummary.jsx
│   │   ├── ConflictResolution.jsx
│   │   ├── ComponentErrorBoundary.jsx
│   │   ├── ConfirmDialog.jsx
│   │   └── InlineEditor.jsx
│   │
│   ├── context/
│   │   ├── TripContext.js
│   │   ├── TripProvider.jsx
│   │   ├── tripReducer.js
│   │   ├── historyReducer.js
│   │   ├── initialState.js
│   │   ├── SettingsContext.js
│   │   └── SettingsProvider.jsx
│   │
│   ├── hooks/
│   │
│   ├── mocks/
│   │   ├── browser.js
│   │   ├── handlers.js
│   │   └── mockDatabase.js
│   │
│   ├── services/
│   │   └── tripApi.js
│   │
│   ├── tests/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── setup.js
│   │
│   ├── utils/
│   │   ├── helpers.js
│   │   ├── validators.js
│   │   ├── storage.js
│   │   ├── syncStorage.js
│   │   ├── mutationQueue.js
│   │   └── seedDemoData.js
│   │
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
├── eslint.config.js
└── README.md
```

## Generating Demo Data (500+ Activities)

The project includes a development utility that generates a large itinerary for testing rendering performance and virtualization.

**File:** `src/utils/seedDemoData.js`

The utility generates:

- 10 additional demo days.
- 60 activities per demo day.
- 600 additional activities.
- 605 total activities, including the 5 original activities.

### How to Generate the Dataset

1. Start the development server:

```bash
npm run dev
```

2. Open the application in your browser.

3. Make sure the application is online and all changes are synchronized.

4. Open the browser Developer Tools using F12.

5. Navigate to the Console tab.

6. Execute:

```javascript
const { seedDemoData } = await import('/src/utils/seedDemoData.js');

seedDemoData();
```

7. Refresh the application and wait for synchronization to complete.

The generated dataset can then be used to test the application's optimized activity rendering and scrolling behavior.

**Important:** This utility is intended for development and performance testing. It is not executed automatically during normal application startup.

## Architecture & Engineering Trade-offs

### 1. Component Architecture

The application follows a component-based architecture to separate responsibilities and make the code easier to maintain. The main App component combines the Header, BudgetSummary, Toolbar, and ItineraryBoard components. The ItineraryBoard organizes the itinerary into individual DayColumn components, while each ActivityCard handles the presentation and interaction of an activity.

Reusable components such as InlineEditor and ConfirmDialog reduce duplicated code. This approach makes individual features easier to develop, test, and modify without affecting the entire application.

### 2. Global State Management

Tripwise uses React Context API together with useReducer to manage shared trip information. The TripProvider acts as the central state provider, while tripReducer handles actions such as adding days, updating activities, deleting activities, and moving activities between days.

A separate historyReducer manages undo and redo operations. It maintains past, present, and future states, allowing users to restore previous itinerary versions. The history is limited to 50 previous states to prevent unnecessary memory consumption.

Local component state is managed using useState for temporary interface interactions, while useEffect handles browser-related side effects and data persistence.

### 3. Persistence and Offline Synchronization

Trip data is stored in localStorage so users can continue working without an internet connection. Synchronization metadata and pending mutations are stored separately to keep track of the latest confirmed server version and unsynchronized changes.

Mock Service Worker simulates server communication, network delays, and server failures. When users modify their itinerary, the interface updates immediately. The synchronization process then sends the updated state to the simulated server.

If the user is offline, changes are added to a persistent mutation queue. Once connectivity returns, pending changes are synchronized. The application also periodically checks for external server updates.

When a version conflict occurs, the application displays a conflict resolution panel. Users can either keep their local changes or accept the newer server version.

### 4. URL Synchronization

Search queries and selected category filters are synchronized with browser URL parameters. This allows users to refresh the page or share a URL while preserving their current filtered view.

The filters remain separate from the main trip state, preventing search and filtering operations from unnecessarily modifying itinerary data.

### 5. Performance Optimization

Large itineraries can cause unnecessary rendering and affect scrolling performance. To address this, the application uses TanStack Virtual to render only the activities needed in the visible scrolling area rather than mounting every activity card simultaneously.

This reduces the number of rendered elements and improves performance when working with hundreds of activities.

The application also uses React memoization techniques and lazy loading where appropriate to reduce unnecessary work and avoid loading certain components before they are needed.

### 6. Engineering Trade-offs

Using localStorage provides a simple persistence solution without requiring an external database, although it is limited by browser storage capacity and does not provide real multi-user collaboration.

Mock Service Worker allows synchronization scenarios and server failures to be tested without deploying a backend. However, it represents a simulated server rather than a production API.

The application uses full-state snapshots in its mutation queue instead of storing individual field-level operations. This simplifies synchronization and recovery but can increase storage usage when many changes are pending.

These decisions prioritize a reliable, understandable implementation while keeping the application manageable within the assignment scope.

## Performance Debugging Challenge

During large-dataset testing, the application displayed 605 activities, but inspecting the DOM using the browser console initially showed only a small number of rendered activity cards.

This appeared to indicate that some activities were missing.

To investigate, the activity data count was compared with the number of rendered list elements using `querySelectorAll()`.

The investigation showed that the application was using virtualization. Only a limited number of activity cards were mounted in the DOM at a time, depending on the visible scrolling area.

After inspecting the list while scrolling and comparing the rendered elements with the underlying activity data, we confirmed that all activities were present.

This demonstrated the difference between the total number of stored activities and the number of DOM elements currently rendered. It also confirmed that virtualization was working as intended.

## Testing

The project includes unit tests and integration tests using Vitest and React Testing Library.

The tests cover areas such as:

- Trip reducer operations.
- Activity and day management.
- Local storage persistence.
- Synchronization metadata.
- Mutation queue behavior.
- Undo and redo functionality.
- Offline synchronization.
- Server version conflict detection.
- Conflict resolution.
- Retry after failed synchronization.
- Background server-change detection.

To run the tests:

```bash
npm test
```

To run the synchronization integration tests separately:

```bash
npx vitest run src/tests/integration/TripProvider.sync.integration.test.jsx
```

## Project Status

The main application features and synchronization workflow have been implemented.

The application has been tested with a large demo dataset containing 605 activities, and the synchronization integration test suite has been executed successfully.

The project is prepared for final review and submission.

---

**Tripwise – Your journey, your plan.**