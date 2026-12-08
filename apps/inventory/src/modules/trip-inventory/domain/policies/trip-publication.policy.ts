import type { TripPublishedEvent } from '@app/contracts';

export type PublicationRefusalCode =
  | 'OCCUPIED_SEAT_REMOVED'
  | 'OCCUPIED_ROUTE_CHANGED'
  | 'OCCUPIED_SEAT_LAYOUT_CHANGED'
  | 'OCCUPIED_COACH_CLASS_CHANGED';

export function isPublicationRefusalCode(
  value: string,
): value is PublicationRefusalCode {
  return (
    value === 'OCCUPIED_SEAT_REMOVED' ||
    value === 'OCCUPIED_ROUTE_CHANGED' ||
    value === 'OCCUPIED_SEAT_LAYOUT_CHANGED' ||
    value === 'OCCUPIED_COACH_CLASS_CHANGED'
  );
}

export class TripPublicationRefusedError extends Error {
  constructor(readonly code: PublicationRefusalCode) {
    super(code);
    this.name = 'TripPublicationRefusedError';
  }
}

export interface ExistingTripSnapshot {
  status: string;
  publicationVersion: number;
  stops: { stationId: string; position: number }[];
  coaches: {
    coachId: string;
    classId: string;
    seats: {
      seatId: string;
      seatNumber: string;
      rowNumber: number;
      position: number;
      side: string;
      adjacencyGroup: string;
      occupied: boolean;
    }[];
  }[];
}

export type PublicationDecision =
  | { kind: 'apply' }
  | { kind: 'ignore' }
  | { kind: 'refuse'; code: PublicationRefusalCode };

function stopsMatch(
  current: ExistingTripSnapshot['stops'],
  incoming: TripPublishedEvent['stops'],
): boolean {
  return (
    current.length === incoming.length &&
    current.every(
      (stop, index) =>
        stop.position === incoming[index].position &&
        stop.stationId === incoming[index].stationId,
    )
  );
}

export function decideTripPublication(
  current: ExistingTripSnapshot | null,
  incoming: TripPublishedEvent,
): PublicationDecision {
  if (!current) return { kind: 'apply' };
  if (current.status !== 'PUBLISHED') return { kind: 'ignore' };
  if (incoming.timetableVersion <= current.publicationVersion) {
    return { kind: 'ignore' };
  }

  const incomingCoaches = new Map(
    incoming.coaches.map((coach) => [coach.coachId, coach]),
  );

  for (const coach of current.coaches) {
    const newCoach = incomingCoaches.get(coach.coachId);
    if (!newCoach) {
      if (coach.seats.some((seat) => seat.occupied)) {
        return { kind: 'refuse', code: 'OCCUPIED_SEAT_REMOVED' };
      }
      continue;
    }

    if (coach.classId !== newCoach.class.id) {
      if (coach.seats.some((seat) => seat.occupied)) {
        return { kind: 'refuse', code: 'OCCUPIED_COACH_CLASS_CHANGED' };
      }
    }

    const newSeats = new Map(
      newCoach.seats.map((seat) => [seat.seatNumber, seat]),
    );
    for (const seat of coach.seats) {
      const newSeat = newSeats.get(seat.seatNumber);
      if (!newSeat) {
        if (seat.occupied) {
          return { kind: 'refuse', code: 'OCCUPIED_SEAT_REMOVED' };
        }
        continue;
      }

      const layoutChanged =
        seat.rowNumber !== newSeat.rowNumber ||
        seat.position !== newSeat.position ||
        seat.side !== newSeat.side ||
        seat.adjacencyGroup !== newSeat.adjacencyGroup;
      if (seat.occupied && layoutChanged) {
        return { kind: 'refuse', code: 'OCCUPIED_SEAT_LAYOUT_CHANGED' };
      }
    }
  }

  const occupied = current.coaches.some((coach) =>
    coach.seats.some((seat) => seat.occupied),
  );
  if (occupied && !stopsMatch(current.stops, incoming.stops)) {
    return { kind: 'refuse', code: 'OCCUPIED_ROUTE_CHANGED' };
  }

  return { kind: 'apply' };
}
