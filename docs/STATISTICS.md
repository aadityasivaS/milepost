# Statistics Integrity

All statistics are derived strictly from saved records inside `src/domain/calculations/statistics.ts`:

- **Completed only**: `planned`, `cancelled`, and `not_taken` journeys are excluded from totals, rankings, and Wrapped stories.
- **No fabricated zeros**: Unknown distances and durations are excluded from sums and reported with coverage counts (`knownCount` of `totalCompleted`).
- **Explicit basis**: User-entered, verified, and great-circle estimate distances are tracked separately. Actual and scheduled durations are tracked separately.
- **Cosmic comparisons**:
  - Earth circumference: `40,075 km`
  - Average Earth–Moon distance (one-way): `384,400 km`
  - Average Earth–Sun distance (one-way): `149,597,870 km`
- **No straight-line rail/road distances**: Great-circle arcs and optional distance estimates are labelled strictly as estimates for flights.

