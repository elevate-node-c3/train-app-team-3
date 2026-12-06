# Inventory service

Inventory consumes Catalog's `trip-published` event and stores a local snapshot
of each trip's ordered stops, coaches, classes, seats, and layout adjacency.
The event is persisted in Catalog's outbox in the same transaction that creates
the dated trip; Inventory materializes the complete snapshot and records its
inbox event in one database transaction. The Catalog seed uses that same
timetable publication path.

The publication carries the complete snapshot rather than having Inventory
request it from Catalog. This costs more broker bandwidth, especially during
large timetable generations, but avoids a cross-service request, removes a
startup/order dependency, and makes replay deterministic when Catalog is
temporarily unavailable.

An occupation from stop position `i` to stop position `j` is represented by the
PostgreSQL half-open range `[i,j)`. Thus journeys ending and starting at the
same stop do not overlap. The `EXCLUDE USING gist` constraint on trip, seat, and
overlapping ranges prevents duplicate held or sold occupations at the database
boundary; application checks are not relied upon for that guarantee.

Inventory emits `trip-seats-created` with an initial availability count for
each seat class and unambiguous ordered stop pair. Catalog stores these as
versioned snapshots and reads counts in one batch query for search results.
The snapshot is a copy; Inventory remains the source of truth.

Feature code follows the Catalog module structure:

- `modules/seat`: coach and seat snapshots.
- `modules/segment`: ordered stops, segment-range policy, and seat occupations.
- `modules/hold`: hold model and persistence scaffold; hold workflows are not
  exposed by this publication story.
- `modules/trip-inventory`: publication consumer, projection, and availability
  endpoint.

Run the inventory schema migrations with `npm run migration:run:inventory`.
Runtime requires `INVENTORY_DB_*`, `RABBITMQ_URL`, and a 32-byte hexadecimal
`OUTBOX_ENCRYPTION_KEY`.
