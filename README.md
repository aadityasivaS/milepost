# MILEPOST

**Your year in motion.**

MILEPOST is a local-first personal travel yearbook web application for recording flights, trains, road trips and boats/ferries. It turns your entries into an interactive world atlas, chronological diary, personal passport, statistical retrospective and Wrapped-style annual recap.

## Features

- **Effortless logging**: Add a journey in seconds with just date, mode, origin and destination. Uses the Liquid Glass `GlassActionButton` for the primary asynchronous save action.
- **Geek Mode (OFF by default)**: Persistent global toggle revealing optional technical fields for flights, trains, road trips and boats, plus enthusiast rankings in Statistics and Wrapped. Turning Geek Mode off never deletes saved metadata.
- **Interactive World Atlas**: MapLibre GL JS powered by OpenFreeMap (`VITE_MAP_STYLE_URL`, no API key required) with schematic route connections, great-circle flight arcs, filters, fly-to focus and click-to-pin coordinate selection. Graceful schematic fallback when tiles are unavailable.
- **Journal & Passport**: Chronological diary with search/filtering and manual visit-status tracking (`visited`, `overnight`, `transit`, `wishlist`).
- **Statistical Integrity**: Completed-only calculations, explicit coverage counts, unknown values never treated as zero, and Earth/Moon/Sun comparisons.
- **Annual Wrapped**: Full-screen story deck skipping empty chapters, with PNG export via `html-to-image`.
- **Local-first privacy**: All data lives in your browser's IndexedDB via Dexie, with validated JSON export/import and an optional 18-journey fictional example archive.

## Getting Started

```bash
npm install
npm run dev
```

Build and test:

```bash
npm run test
npm run build
```

## Configuration

Copy `.env.example` to `.env` to override the default OpenFreeMap tile style:

```bash
VITE_MAP_STYLE_URL=https://tiles.openfreemap.org/styles/liberty
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Data Model](docs/DATA_MODEL.md)
- [Statistics Integrity](docs/STATISTICS.md)
- [Roadmap](docs/ROADMAP.md)

