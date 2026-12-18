# Architecture

MILEPOST is structured around clean separation between presentation, domain logic, and persistence:

- `src/domain/`: Pure TypeScript types, Zod validation schemas, geographic math (haversine, great-circle arcs), timezone-safe calendar date utilities, and the statistics calculation engine.
- `src/data/`: Versioned Dexie IndexedDB database (`MilepostDatabase`), repository abstraction (`ArchiveRepository` + `DexieArchiveRepository`), JSON backup helpers, and fictional demo archive generator.
- `src/components/`: Layout shell, shared editorial components, and untouched Liquid Glass UI components installed under `src/components/liquid-glass/`.
- `src/features/`: Feature modules (`overview`, `atlas`, `journal`, `journeys`, `places`, `statistics`, `wrapped`, `settings`).
- `src/app/`: Context provider (`AppProviders`), router, and root `App`.

## Replacing IndexedDB later

All UI and feature components access storage through `archiveRepository` (`ArchiveRepository` interface). To move to a FastAPI + PostgreSQL backend, provide an HTTP implementation of `ArchiveRepository` without rewriting presentation components.

