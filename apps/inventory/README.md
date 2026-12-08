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

## Seat allocation

Inventory allocates seats inside a hold. The request names passengers, a class,
and one or more trip segments; it never names a coach or seat. Availability is
read from Inventory's published snapshot and considers only seats unoccupied
for the entire half-open segment. The database exclusion constraint remains the
authority when the hold is written. On a concurrent seat conflict, Inventory
re-reads availability and retries up to three times before returning
`SEAT_TAKEN`.

Adjacency is a property of the published layout: seats must be in the same row
and adjacency group (the same side of the aisle), with consecutive layout
positions. Seat numbers are labels only. The Catalog seed layouts look like
this, with `|` marking the aisle:

```text
2+1:  [1][2] | [3]
2+2:  [1][2] | [3][4]
3+2:  [1][2][3] | [4][5]
```

In every seeded layout, one traveller has a single seat; two can be side by
side on either side with at least two seats; three can be side by side only in
the 3+2 layout's three-seat side; four cannot all be side by side. A group of
four can still be kept in one coach when four seats are free there.

Allocation precedence and deterministic tie-breaks:

1. Use a complete side-by-side run in one coach, if available.
2. Otherwise, use one coach if it has enough seats. Prefer the subset with the
   most adjacent companion pairs.
3. Otherwise, use the fewest coaches possible, then maximize adjacent
   companion pairs across the group.
4. Ties are resolved by coach position, row, adjacency-group name, position,
   then seat number in lexicographic order. This applies when selecting among
   coaches and seat sets.

A solo traveller is steered to a free seat with no free adjacent seat before
choosing a seat that would break up a free pair. The same ordered tie-break
applies when several such seats exist. Allocation is a pure policy with no
database, clock, or network access.

Every leg reports `SIDE_BY_SIDE`, `SAME_COACH`, or `SPLIT`. A split includes
the stable `GROUP_SEATS_SPLIT` code and English/Arabic notice. Each leg is
allocated independently, so round trips can have different outcomes. Requests
are all-or-nothing for groups of one to four; insufficient capacity returns
`INSUFFICIENT_SEATS` and the number of seats free on that segment. This service
does not publish an allocation event of its own.

Feature code follows the Catalog module structure:

- `modules/seat`: coach and seat snapshots.
- `modules/segment`: ordered stops, segment-range policy, and seat occupations.
- `modules/hold`: bounded, transactional seat allocation and hold persistence.
- `modules/trip-inventory`: publication consumer, projection, and availability
  endpoint.

Run the inventory schema migrations with `npm run migration:run:inventory`.
Runtime requires `INVENTORY_DB_*`, `RABBITMQ_URL`, and a 32-byte hexadecimal
`OUTBOX_ENCRYPTION_KEY`.
