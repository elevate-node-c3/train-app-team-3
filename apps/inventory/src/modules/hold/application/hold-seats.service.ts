import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { resolveSegmentRange } from '../../segment/domain/policies/segment-range';
import { InventoryOccupationStatus } from '../../segment/infrastructure/entities/inventory-occupation.typeorm.entity';
import { InventoryTripStatus } from '../../trip-inventory/infrastructure/entities/inventory-trip.typeorm.entity';
import {
  AllocationLevel,
  allocateSeats,
} from '../../seat/domain/policies/seat-allocation';
import { HoldStatus } from '../domain/entities/hold.model';

const HOLD_DURATION_MS = 10 * 60 * 1000;
const MAX_HOLD_ATTEMPTS = 3;

export interface HoldLegInput {
  tripId: string;
  seatClassId: string;
  originStationId: string;
  destinationStationId: string;
}

export interface HeldSeatResult {
  passengerId: string;
  tripId: string;
  legIndex: number;
  coach: string;
  seat: string;
  allocationLevel: AllocationLevel;
}

export interface HoldLegResult {
  tripId: string;
  originStationId: string;
  destinationStationId: string;
  allocationLevel: AllocationLevel;
  splitNotice?: {
    code: 'GROUP_SEATS_SPLIT';
    messageEn: string;
    messageAr: string;
  };
}

export interface HoldSeatsResult {
  holdId: string;
  expiresAt: string;
  seats: HeldSeatResult[];
  legs: HoldLegResult[];
}

export class InsufficientSeatsError extends Error {
  constructor(readonly availableSeats: number) {
    super(`INSUFFICIENT_SEATS:available_seats=${availableSeats}`);
    this.name = 'InsufficientSeatsError';
  }
}

export class SeatTakenError extends Error {
  constructor() {
    super('SEAT_TAKEN');
    this.name = 'SeatTakenError';
  }
}

export class HoldTripNotFoundError extends Error {
  constructor() {
    super('TRIP_NOT_FOUND');
    this.name = 'HoldTripNotFoundError';
  }
}

export class HoldTripNotAvailableError extends Error {
  constructor() {
    super('TRIP_NOT_AVAILABLE');
    this.name = 'HoldTripNotAvailableError';
  }
}

interface FreeSeatRow {
  seatId: string;
  coachId: string;
  coachNumber: number;
  coachPosition: number;
  seatNumber: string;
  rowNumber: number;
  position: number;
  adjacencyGroup: string;
}

interface TripStopRow {
  stationId: string;
  position: number;
}

function isSeatConflict(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('driverError' in error)) {
    return false;
  }
  const driverError = error.driverError;
  return (
    typeof driverError === 'object' &&
    driverError !== null &&
    'code' in driverError &&
    driverError.code === '23P01'
  );
}

@Injectable()
export class HoldSeatsService {
  constructor(private readonly dataSource: DataSource) {}

  async holdSeats(
    userId: string,
    passengerIds: string[],
    legs: HoldLegInput[],
  ): Promise<HoldSeatsResult> {
    for (let attempt = 1; attempt <= MAX_HOLD_ATTEMPTS; attempt++) {
      try {
        return await this.dataSource.transaction((manager) =>
          this.createHold(manager, userId, passengerIds, legs),
        );
      } catch (error) {
        if (!isSeatConflict(error)) throw error;
        if (attempt === MAX_HOLD_ATTEMPTS) throw new SeatTakenError();
      }
    }
    throw new SeatTakenError();
  }

  private async createHold(
    manager: EntityManager,
    userId: string,
    passengerIds: string[],
    legs: HoldLegInput[],
  ): Promise<HoldSeatsResult> {
    const tripIds = [...new Set(legs.map((leg) => leg.tripId))].sort();
    for (const tripId of tripIds) {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [
        `inventory-trip:${tripId}`,
      ]);
    }

    const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);
    const [hold] = (await manager.query(
      `INSERT INTO inventory_holds (user_id, status, expires_at, extension_used)
       VALUES ($1, $2, $3, false)
       RETURNING id`,
      [userId, HoldStatus.ACTIVE, expiresAt],
    )) as { id: string }[];

    const heldSeats: HeldSeatResult[] = [];
    const legResults: HoldLegResult[] = [];

    for (let legIndex = 0; legIndex < legs.length; legIndex++) {
      const leg = legs[legIndex];
      await manager.query(
        `UPDATE inventory_occupations
         SET status = $2
         WHERE trip_id = $1 AND status = $3
           AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP`,
        [leg.tripId, InventoryOccupationStatus.EXPIRED, InventoryOccupationStatus.HELD],
      );

      const tripRows = (await manager.query(
        `SELECT status FROM inventory_trips WHERE id = $1`,
        [leg.tripId],
      )) as { status: InventoryTripStatus }[];
      if (!tripRows.length) throw new HoldTripNotFoundError();
      if (tripRows[0].status !== InventoryTripStatus.PUBLISHED) {
        throw new HoldTripNotAvailableError();
      }

      const stops = (await manager.query(
        `SELECT station_id AS "stationId", position
         FROM inventory_trip_stops
         WHERE trip_id = $1
         ORDER BY position`,
        [leg.tripId],
      )) as TripStopRow[];
      const range = resolveSegmentRange(
        stops,
        leg.originStationId,
        leg.destinationStationId,
      );
      const freeSeats = (await manager.query(
        `SELECT seat.id AS "seatId",
                coach.id AS "coachId",
                coach.coach_number AS "coachNumber",
                coach.position AS "coachPosition",
                seat.seat_number AS "seatNumber",
                seat.row_number AS "rowNumber",
                seat.position,
                seat.adjacency_group AS "adjacencyGroup"
         FROM inventory_coaches coach
         JOIN inventory_seats seat ON seat.coach_id = coach.id
         WHERE coach.trip_id = $1
           AND coach.coach_class_id = $2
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
                   && int4range($3::integer, $4::integer, '[)')
           )
         ORDER BY coach.position, seat.row_number, seat.adjacency_group,
                  seat.position, seat.seat_number`,
        [leg.tripId, leg.seatClassId, range.fromPosition, range.toPosition],
      )) as FreeSeatRow[];

      if (freeSeats.length < passengerIds.length) {
        throw new InsufficientSeatsError(freeSeats.length);
      }
      const allocation = allocateSeats(freeSeats, passengerIds.length);
      if (!allocation) throw new InsufficientSeatsError(freeSeats.length);

      for (let index = 0; index < allocation.seats.length; index++) {
        const seat = allocation.seats[index];
        await manager.query(
          `INSERT INTO inventory_occupations
             (trip_id, seat_id, passenger_id, hold_id, segment_range, status, expires_at)
           VALUES ($1, $2, $3, $4, $5::int4range, $6, $7)`,
          [
            leg.tripId,
            seat.seatId,
            passengerIds[index],
            hold.id,
            range.postgresRange,
            InventoryOccupationStatus.HELD,
            expiresAt,
          ],
        );
        heldSeats.push({
          passengerId: passengerIds[index],
          tripId: leg.tripId,
          legIndex,
          coach: String(seat.coachNumber),
          seat: seat.seatNumber,
          allocationLevel: allocation.level,
        });
      }

      legResults.push({
        tripId: leg.tripId,
        originStationId: leg.originStationId,
        destinationStationId: leg.destinationStationId,
        allocationLevel: allocation.level,
        ...(allocation.level === 'SPLIT'
          ? {
              splitNotice: {
                code: 'GROUP_SEATS_SPLIT' as const,
                messageEn: 'Your group has been split across coaches.',
                messageAr: 'تم توزيع مجموعتك على أكثر من عربة.',
              },
            }
          : {}),
      });
    }

    return {
      holdId: hold.id,
      expiresAt: expiresAt.toISOString(),
      seats: heldSeats,
      legs: legResults,
    };
  }
}
