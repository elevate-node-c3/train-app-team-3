import { randomUUID } from 'crypto';
import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In, ObjectLiteral } from 'typeorm';
import type {
  TripPublishedEvent,
  TripPublicationRefusedEvent,
  TripSeatsCreatedEvent,
  TripWithdrawnEvent,
} from '@app/contracts';
import { CorrelationContext } from 'libs/observability/src/correlation-context';
import { OutboxEncryptionService } from 'libs/outbox/outbox-encryption.service';
import { OutboxEvent } from 'libs/outbox/outbox.entity';
import {
  InventoryCoach,
} from '../../../seat/infrastructure/entities/inventory-coach.typeorm.entity';
import {
  InventoryOccupation,
  InventoryOccupationStatus,
} from '../../../segment/infrastructure/entities/inventory-occupation.typeorm.entity';
import {
  InventoryProcessedEvent,
} from '../entities/inventory-processed-event.typeorm.entity';
import {
  InventorySeat,
} from '../../../seat/infrastructure/entities/inventory-seat.typeorm.entity';
import {
  InventoryTrip,
  InventoryTripStatus,
} from '../entities/inventory-trip.typeorm.entity';
import {
  InventoryTripStop,
} from '../../../segment/infrastructure/entities/inventory-trip-stop.typeorm.entity';
import {
  decideTripPublication,
  ExistingTripSnapshot,
  isPublicationRefusalCode,
  PublicationRefusalCode,
  TripPublicationRefusedError,
} from '../../domain/policies/trip-publication.policy';
import {
  resolveSegmentRange,
} from '../../../segment/domain/policies/segment-range';
import {
  TripAvailabilityQuery,
  TripInventoryRepository,
} from '../../domain/repositories/trip-inventory.repository';
import { InventoryTripClosure } from '../entities/inventory-trip-closure.typeorm.entity';

interface TransactionResult {
  kind: 'applied' | 'ignored' | 'duplicate' | 'refused';
  reasonCode?: PublicationRefusalCode;
}

@Injectable()
export class TypeOrmTripInventoryRepository
  implements TripInventoryRepository
{
  constructor(
    private readonly dataSource: DataSource,
    private readonly encryption: OutboxEncryptionService,
  ) {}

  async applyPublication(event: TripPublishedEvent) {
    const result = await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `inventory-trip:${event.tripId}`,
      ]);

      const inboxRows = (await manager.query(
        `INSERT INTO "inventory_processed_events" ("event_id", "event_type", "outcome")
         VALUES ($1, $2, 'PROCESSING')
         ON CONFLICT ("event_id") DO NOTHING
         RETURNING "event_id"`,
        [event.eventId, event.eventType],
      )) as { event_id: string }[];

      if (inboxRows.length === 0) {
        const previous = await manager.findOneBy(InventoryProcessedEvent, {
          eventId: event.eventId,
        });
        if (previous?.outcome.startsWith('REFUSED:')) {
          const reasonCode = previous.outcome.slice('REFUSED:'.length);
          if (!isPublicationRefusalCode(reasonCode)) {
            throw new Error(
              `Unknown stored trip publication refusal code: ${reasonCode}`,
            );
          }
          return {
            kind: 'refused',
            reasonCode,
          } satisfies TransactionResult;
        }
        return { kind: 'duplicate' } satisfies TransactionResult;
      }

      const trip = await manager.findOne(InventoryTrip, {
        where: { id: event.tripId },
        lock: { mode: 'pessimistic_write' },
      });
      await this.expireHeldOccupations(manager, event.tripId);
      const closure = await manager.findOneBy(InventoryTripClosure, {
        tripId: event.tripId,
      });
      if (closure) {
        await manager.update(
          InventoryProcessedEvent,
          { eventId: event.eventId },
          { outcome: 'IGNORED' },
        );
        return { kind: 'ignored' } satisfies TransactionResult;
      }
      const snapshot = trip
        ? await this.loadSnapshot(manager, trip)
        : null;
      const decision = decideTripPublication(snapshot, event);

      if (decision.kind === 'ignore') {
        await manager.update(
          InventoryProcessedEvent,
          { eventId: event.eventId },
          { outcome: 'IGNORED' },
        );
        return { kind: 'ignored' } satisfies TransactionResult;
      }

      if (decision.kind === 'refuse') {
        await manager.update(
          InventoryProcessedEvent,
          { eventId: event.eventId },
          { outcome: `REFUSED:${decision.code}` },
        );
        await this.enqueueRefusal(manager, event, decision.code);
        return {
          kind: 'refused',
          reasonCode: decision.code,
        } satisfies TransactionResult;
      }

      await this.materializeTrip(manager, event, trip);
      await this.enqueueSeatsCreated(manager, event);
      await manager.update(
        InventoryProcessedEvent,
        { eventId: event.eventId },
        { outcome: 'APPLIED' },
      );
      return { kind: 'applied' } satisfies TransactionResult;
    });

    if (result.kind === 'refused') {
      throw new TripPublicationRefusedError(result.reasonCode!);
    }
    return result;
  }

  async closeTrip(event: TripWithdrawnEvent): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `inventory-trip:${event.tripId}`,
      ]);
      const inserted = (await manager.query(
        `INSERT INTO "inventory_processed_events" ("event_id", "event_type", "outcome")
         VALUES ($1, $2, 'PROCESSING')
         ON CONFLICT ("event_id") DO NOTHING
         RETURNING "event_id"`,
        [event.eventId, event.eventType],
      )) as { event_id: string }[];
      if (inserted.length === 0) return;

      await manager.update(
        InventoryTrip,
        { id: event.tripId, status: InventoryTripStatus.PUBLISHED },
        { status: InventoryTripStatus.CLOSED },
      );
      await manager.upsert(
        InventoryTripClosure,
        {
          tripId: event.tripId,
          eventId: event.eventId,
          closedAt: new Date(event.occurredAt),
        },
        ['tripId'],
      );
      await manager.update(
        InventoryProcessedEvent,
        { eventId: event.eventId },
        { outcome: 'APPLIED' },
      );
    });
  }

  async getAvailability(
    query: TripAvailabilityQuery,
  ): Promise<Map<string, number>> {
    if (query.tripIds.length === 0) return new Map();
    const tripIds = [...new Set(query.tripIds)];
    await this.dataSource.query(
      `UPDATE inventory_occupations
       SET status = 'EXPIRED'
       WHERE trip_id = ANY($1::uuid[]) AND status = 'HELD'
         AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP`,
      [tripIds],
    );
    const stopRows = (await this.dataSource.query(
      `SELECT trip_id AS "tripId", station_id AS "stationId", position
       FROM inventory_trip_stops
       WHERE trip_id = ANY($1::uuid[])
       ORDER BY trip_id, position`,
      [tripIds],
    )) as { tripId: string; stationId: string; position: number }[];
    const stopsByTrip = new Map<
      string,
      { stationId: string; position: number }[]
    >();
    for (const stop of stopRows) {
      const stops = stopsByTrip.get(stop.tripId) ?? [];
      stops.push({ stationId: stop.stationId, position: stop.position });
      stopsByTrip.set(stop.tripId, stops);
    }

    const validRoutes: {
      tripId: string;
      fromPosition: number;
      toPosition: number;
    }[] = [];
    for (const tripId of tripIds) {
      const stops = stopsByTrip.get(tripId);
      if (!stops) continue;
      const range = resolveSegmentRange(
        stops,
        query.originStationId,
        query.destinationStationId,
      );
      validRoutes.push({
        tripId,
        fromPosition: range.fromPosition,
        toPosition: range.toPosition,
      });
    }
    if (validRoutes.length === 0) return new Map();

    const rows = (await this.dataSource.query(
      `WITH routes AS (
         SELECT *
         FROM unnest($1::uuid[], $2::integer[], $3::integer[])
           AS route(trip_id, from_position, to_position)
       )
       SELECT trip.id AS "tripId", count(seat.id)::int AS "availableSeats"
       FROM routes
       JOIN inventory_trips trip
         ON trip.id = routes.trip_id AND trip.status = 'PUBLISHED'
       LEFT JOIN inventory_coaches coach
         ON coach.trip_id = trip.id AND coach.coach_class_id = $4
       LEFT JOIN inventory_seats seat
         ON seat.coach_id = coach.id
         AND NOT EXISTS (
           SELECT 1
           FROM inventory_occupations occupation
           WHERE occupation.trip_id = trip.id
             AND occupation.seat_id = seat.id
             AND (
               occupation.status = 'SOLD'
               OR (occupation.status = 'HELD'
                   AND (occupation.expires_at IS NULL
                        OR occupation.expires_at > CURRENT_TIMESTAMP))
             )
             AND occupation.segment_range
                 && int4range(routes.from_position, routes.to_position, '[)')
         )
       GROUP BY trip.id`,
      [
        validRoutes.map((route) => route.tripId),
        validRoutes.map((route) => route.fromPosition),
        validRoutes.map((route) => route.toPosition),
        query.seatClassId,
      ],
    )) as { tripId: string; availableSeats: number }[];

    return new Map(
      rows.map((row) => [row.tripId, Number(row.availableSeats)]),
    );
  }

  private async loadSnapshot(
    manager: EntityManager,
    trip: InventoryTrip,
  ): Promise<ExistingTripSnapshot> {
    const [stops, coaches, seats, occupiedRows] = await Promise.all([
      manager.find(InventoryTripStop, {
        where: { tripId: trip.id },
        order: { position: 'ASC' },
      }),
      manager.find(InventoryCoach, { where: { tripId: trip.id } }),
      manager.find(InventorySeat, { where: { tripId: trip.id } }),
      manager
        .getRepository(InventoryOccupation)
        .createQueryBuilder('occupation')
        .select('DISTINCT occupation.seatId', 'seatId')
        .where('occupation.tripId = :tripId', { tripId: trip.id })
        .andWhere(
          `(occupation.status = :sold OR
            (occupation.status = :held AND
             (occupation.expiresAt IS NULL OR occupation.expiresAt > CURRENT_TIMESTAMP)))`,
          {
            sold: InventoryOccupationStatus.SOLD,
            held: InventoryOccupationStatus.HELD,
          },
        )
        .getRawMany<{ seatId: string }>(),
    ]);

    const occupiedIds = new Set(occupiedRows.map((row) => row.seatId));
    const seatsByCoach = new Map<string, InventorySeat[]>();
    for (const seat of seats) {
      const coachSeats = seatsByCoach.get(seat.coachId) ?? [];
      coachSeats.push(seat);
      seatsByCoach.set(seat.coachId, coachSeats);
    }

    return {
      status: trip.status,
      publicationVersion: trip.publicationVersion,
      stops: stops.map(({ stationId, position }) => ({ stationId, position })),
      coaches: coaches.map((coach) => ({
        coachId: coach.sourceCoachId,
        classId: coach.coachClassId,
        seats: (seatsByCoach.get(coach.id) ?? []).map((seat) => ({
          seatId: seat.id,
          seatNumber: seat.seatNumber,
          rowNumber: seat.rowNumber,
          position: seat.position,
          side: seat.side,
          adjacencyGroup: seat.adjacencyGroup,
          occupied: occupiedIds.has(seat.id),
        })),
      })),
    };
  }

  private async materializeTrip(
    manager: EntityManager,
    event: TripPublishedEvent,
    existingTrip: InventoryTrip | null,
  ): Promise<void> {
    const tripRepository = manager.getRepository(InventoryTrip);
    const trip = existingTrip
      ? Object.assign(existingTrip, this.tripFields(event))
      : tripRepository.create({
          id: event.tripId,
          ...this.tripFields(event),
          status: InventoryTripStatus.PUBLISHED,
        });
    await tripRepository.save(trip);

    await manager.delete(InventoryTripStop, { tripId: event.tripId });
    const stopRepository = manager.getRepository(InventoryTripStop);
    await this.insertInBatches(
      manager,
      InventoryTripStop,
      event.stops.map((stop) => stopRepository.create({
        tripId: event.tripId,
        position: stop.position,
        stationId: stop.stationId,
        arrivalTime: stop.arrivalTime,
        departureTime: stop.departureTime,
        arrivalAt: stop.arrivalAt,
        departureAt: stop.departureAt,
        arrivalDate: stop.arrivalDate,
        departureDate: stop.departureDate,
      })),
    );

    const existingCoaches = await manager.find(InventoryCoach, {
      where: { tripId: event.tripId },
    });
    const incomingCoachIds = new Set(event.coaches.map((coach) => coach.coachId));
    for (const oldCoach of existingCoaches) {
      if (!incomingCoachIds.has(oldCoach.sourceCoachId)) {
        await manager.delete(InventoryCoach, { id: oldCoach.id });
      }
    }

    const coachRepository = manager.getRepository(InventoryCoach);
    const retainedCoaches = existingCoaches.filter((coach) =>
      incomingCoachIds.has(coach.sourceCoachId),
    );
    for (const [index, coach] of retainedCoaches.entries()) {
      await manager.update(
        InventoryCoach,
        { id: coach.id },
        { position: -(index + 1) },
      );
    }

    for (const [index, publishedCoach] of event.coaches.entries()) {
      const coach = await coachRepository.save(
        coachRepository.create({
          id: publishedCoach.coachId,
          tripId: event.tripId,
          sourceCoachId: publishedCoach.coachId,
          coachNumber: publishedCoach.coachNumber,
          position: index + 1,
          coachClassId: publishedCoach.class.id,
          coachClassNameAr: publishedCoach.class.nameAr,
          coachClassNameEn: publishedCoach.class.nameEn,
          layoutId: publishedCoach.layoutId,
        }),
      );

      const currentSeats = await manager.find(InventorySeat, {
        where: { coachId: coach.id },
      });
      const incomingSeatNumbers = new Set(
        publishedCoach.seats.map((seat) => seat.seatNumber),
      );
      const removedSeats = currentSeats.filter(
        (seat) => !incomingSeatNumbers.has(seat.seatNumber),
      );
      if (removedSeats.length > 0) {
        await manager.delete(InventorySeat, {
          id: In(removedSeats.map((seat) => seat.id)),
        });
      }

      const currentByNumber = new Map(
        currentSeats.map((seat) => [seat.seatNumber, seat]),
      );
      const seatRepository = manager.getRepository(InventorySeat);
      const additions: InventorySeat[] = [];
      const updates: InventorySeat[] = [];
      for (const seat of publishedCoach.seats) {
        const current = currentByNumber.get(seat.seatNumber);
        if (!current) {
          additions.push(seatRepository.create({
            id: randomUUID(),
            tripId: event.tripId,
            coachId: coach.id,
            seatNumber: seat.seatNumber,
            rowNumber: seat.rowNumber,
            position: seat.position,
            side: seat.side,
            adjacencyGroup: seat.adjacencyGroup,
          }));
        } else {
          Object.assign(current, {
            rowNumber: seat.rowNumber,
            position: seat.position,
            side: seat.side,
            adjacencyGroup: seat.adjacencyGroup,
          });
          updates.push(current);
        }
      }
      if (updates.length > 0) {
        await this.avoidSeatUniquenessCollisions(manager, updates);
      }
      await this.insertInBatches(manager, InventorySeat, additions);
    }
  }

  private async avoidSeatUniquenessCollisions(
    manager: EntityManager,
    seats: InventorySeat[],
  ): Promise<void> {
    for (const seat of seats) {
      await manager.update(InventorySeat, { id: seat.id }, {
        adjacencyGroup: `__tmp_${seat.id.replace(/-/g, '')}`.slice(0, 50),
        position: 0,
      });
    }
    await manager.save(InventorySeat, seats);
  }

  private async insertInBatches<T extends ObjectLiteral>(
    manager: EntityManager,
    entity: new () => T,
    rows: T[],
  ): Promise<void> {
    for (let index = 0; index < rows.length; index += 500) {
      await manager.insert(entity, rows.slice(index, index + 500));
    }
  }

  private tripFields(event: TripPublishedEvent): Partial<InventoryTrip> {
    return {
      trainId: event.trainId,
      trainNumber: event.trainNumber,
      trainTypeId: event.trainType.id,
      trainTypeNameAr: event.trainType.nameAr,
      trainTypeNameEn: event.trainType.nameEn,
      timetableId: event.timetableId,
      timetableVersion: event.timetableVersion,
      serviceDate: event.serviceDate,
      publicationVersion: event.timetableVersion,
      publicationEventId: event.eventId,
    };
  }

  private async enqueueSeatsCreated(
    manager: EntityManager,
    event: TripPublishedEvent,
  ): Promise<void> {
    const stops = [...event.stops].sort((left, right) => left.position - right.position);
    const stationCounts = new Map<string, number>();
    for (const stop of stops) {
      stationCounts.set(stop.stationId, (stationCounts.get(stop.stationId) ?? 0) + 1);
    }
    const routes = stops.flatMap((origin, originIndex) =>
      stops.slice(originIndex + 1).flatMap((destination) =>
        stationCounts.get(origin.stationId) === 1 &&
        stationCounts.get(destination.stationId) === 1
          ? [{
              fromPosition: origin.position,
              toPosition: destination.position,
              originStationId: origin.stationId,
              destinationStationId: destination.stationId,
            }]
          : [],
      ),
    );
    const seatClassIds = [
      ...new Set(event.coaches.map((coach) => coach.class.id)),
    ];
    const availability =
      routes.length > 0 && seatClassIds.length > 0
        ? ((await manager.query(
            `WITH routes AS (
               SELECT *
               FROM unnest($2::integer[], $3::integer[], $4::uuid[], $5::uuid[])
                 AS route(from_position, to_position, origin_station_id, destination_station_id)
             ), seat_classes AS (
               SELECT unnest($6::uuid[]) AS seat_class_id
             )
             SELECT seat_classes.seat_class_id AS "seatClassId",
                    routes.origin_station_id AS "originStationId",
                    routes.destination_station_id AS "destinationStationId",
                    count(seat.id)::int AS "availableSeats"
             FROM routes
             CROSS JOIN seat_classes
             LEFT JOIN inventory_coaches coach
               ON coach.trip_id = $1 AND coach.coach_class_id = seat_classes.seat_class_id
             LEFT JOIN inventory_seats seat
               ON seat.coach_id = coach.id
               AND NOT EXISTS (
                 SELECT 1
                 FROM inventory_occupations occupation
                 WHERE occupation.trip_id = $1
                   AND occupation.seat_id = seat.id
                   AND (
                     occupation.status = 'SOLD'
                     OR (occupation.status = 'HELD'
                         AND (occupation.expires_at IS NULL
                              OR occupation.expires_at > CURRENT_TIMESTAMP))
                   )
                   AND occupation.segment_range
                       && int4range(routes.from_position, routes.to_position, '[)')
               )
             GROUP BY seat_classes.seat_class_id,
                      routes.origin_station_id, routes.destination_station_id`,
            [
              event.tripId,
              routes.map((route) => route.fromPosition),
              routes.map((route) => route.toPosition),
              routes.map((route) => route.originStationId),
              routes.map((route) => route.destinationStationId),
              seatClassIds,
            ],
          )) as {
            seatClassId: string;
            originStationId: string;
            destinationStationId: string;
            availableSeats: number;
          }[])
        : [];

    const eventId = randomUUID();
    const payload: TripSeatsCreatedEvent = {
      version: 1,
      eventId,
      correlationId:
        CorrelationContext.getCurrentCorrelationId() ?? eventId,
      eventType: 'trip-seats-created',
      occurredAt: new Date().toISOString(),
      tripId: event.tripId,
      serviceDate: event.serviceDate,
      publicationVersion: event.timetableVersion,
      availability: availability.map((count) => ({
        seatClassId: count.seatClassId,
        originStationId: count.originStationId,
        destinationStationId: count.destinationStationId,
        availableSeats: Number(count.availableSeats),
      })),
    };
    await this.enqueueOutbox(manager, payload.eventType, eventId, payload);
  }

  private async enqueueRefusal(
    manager: EntityManager,
    event: TripPublishedEvent,
    reasonCode: PublicationRefusalCode,
  ): Promise<void> {
    const eventId = randomUUID();
    const payload: TripPublicationRefusedEvent = {
      version: 1,
      eventId,
      correlationId:
        CorrelationContext.getCurrentCorrelationId() ?? eventId,
      eventType: 'trip-publication-refused',
      occurredAt: new Date().toISOString(),
      tripId: event.tripId,
      publicationEventId: event.eventId,
      publicationVersion: event.timetableVersion,
      reasonCode,
    };
    await this.enqueueOutbox(manager, payload.eventType, eventId, payload);
  }

  private async enqueueOutbox(
    manager: EntityManager,
    routingKey: string,
    eventId: string,
    payload: unknown,
  ): Promise<void> {
    await manager.insert(OutboxEvent, {
      eventId,
      routingKey,
      payload: this.encryption.encryptPayload(payload),
      sentAt: null,
    });
  }

  private async expireHeldOccupations(
    manager: EntityManager,
    tripId: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE inventory_occupations
       SET status = 'EXPIRED'
       WHERE trip_id = $1 AND status = 'HELD'
         AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP`,
      [tripId],
    );
  }
}
