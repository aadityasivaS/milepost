# MILEPOST

**Your year in motion.**

MILEPOST is a local-first travel yearbook. Log flights, trains, road trips, and ferries; then explore your journeys on a world atlas, revisit them in a journal, and see the year take shape in your personal Wrapped.

![MILEPOST opening screen with the slide-to-open control](docs/images/slide-to-open.png)

## What you can do

- **Record journeys** with a date, origin, destination, transport mode, status, notes, and optional distance and duration.
- **Explore an interactive atlas** with route lines, journey filters, map focus, and coordinate picking. The default OpenFreeMap style requires no API key.
- **Keep a journal and travel passport** with search, filters, and visit statuses you set yourself: visited, overnight, transit, or wishlist.
- **Review meaningful statistics.** Only completed journeys count; unknown distances and durations stay unknown, and estimates are distinguished from recorded values.
- **Build an annual Wrapped** with story cards and PNG export.
- **Enable Geek Mode** for optional transport details and enthusiast rankings. Turning it off hides technical details without deleting them.
- **Back up your archive** with validated JSON export and import.

## Get started

You’ll need Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Slide into the yearbook, then log a journey or choose **Load example archive** to explore 18 fictional journeys. Example data is only added when you ask for it.

## Your data and privacy

Journeys, places, visit records, and preferences are stored in the browser’s IndexedDB database. MILEPOST does not require an account or send your archive to an application server. Use the built-in JSON backup before changing browsers or clearing browser data.

The map loads its basemap from OpenFreeMap by default, so displaying the map requires an internet connection. Set `VITE_MAP_STYLE_URL` in a local `.env` file to use another compatible MapLibre style:

```dotenv
VITE_MAP_STYLE_URL=https://tiles.openfreemap.org/styles/liberty
```

## Development

```bash
npm run dev          # Start the Vite development server
npm test             # Run the test suite
npm run build        # Type-check and create a production build
npm run preview      # Preview the production build
npm run audit:ui     # Check UI component policy
```

The production build runs `tsc -b` before Vite. At present, TypeScript reports existing `GeoJSON` namespace and implicit-`any` errors in `src/features/atlas/TravelMap.tsx`.

## Project structure

```text
src/
  app/          Application setup, providers, and routing
  components/   Shared layout and UI components
  data/         IndexedDB repositories, backups, and example data
  domain/       Types, validation, geography, dates, and calculations
  features/     Overview, atlas, journal, journeys, places, statistics, Wrapped, settings
tests/          Repository and statistics tests
docs/           Architecture, data model, statistics, and roadmap
```

## More documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Statistics integrity](docs/STATISTICS.md)
- [Roadmap](docs/ROADMAP.md)
- [UI component policy](docs/UI_COMPONENT_POLICY.md)

