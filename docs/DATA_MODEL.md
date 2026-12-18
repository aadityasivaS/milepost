# Data Model

MILEPOST stores four versioned tables in IndexedDB (`milepost_db`):

1. `places`: Free-text destinations with optional city, region, country, countryCode and coordinates (`latitude`, `longitude`). Coordinates are never invented.
2. `journeys`: Calendar-dated (`YYYY-MM-DD`) records linking `originPlaceId` and `destinationPlaceId`, transport `mode`, `status` (`completed`, `planned`, `cancelled`, `not_taken`), optional `notes`, optional distance/duration with explicit basis (`great_circle_estimate`, `user_entered`, `verified`; `actual`, `scheduled`, `user_entered`), and optional mode-specific `geekDetails`.
3. `placeVisits`: Explicit user-assigned visit statuses (`visited`, `overnight`, `transit`, `wishlist`). Passing through an airport or station never automatically marks a place visited.
4. `preferences`: Singleton `default` record persisting `geekMode` (default `false`), `selectedYear`, and `theme`.

