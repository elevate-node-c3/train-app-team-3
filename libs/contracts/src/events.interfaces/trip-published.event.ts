export const TRIP_PUBLISHED_EVENT_KEY = 'trip-published' as const;
export const TRIP_WITHDRAWN_EVENT_KEY = 'trip-withdrawn' as const;

export interface TripPublishedEvent {
  version: 1;
  eventId: string;
  correlationId: string;
  eventType: typeof TRIP_PUBLISHED_EVENT_KEY;
  occurredAt: string;
  tripId: string;
  trainId: string;
  trainNumber: number;
  trainType: { id: string; nameAr: string; nameEn: string };
  timetableId: string;
  timetableVersion: number;
  serviceDate: string;
  stops: {
    stationId: string;
    position: number;
    arrivalTime: string | null;
    departureTime: string | null;
    arrivalAt: string | null;
    departureAt: string | null;
    arrivalDate: string | null;
    departureDate: string | null;
  }[];
  coaches: {
    coachId: string;
    coachNumber: number;
    class: { id: string; nameAr: string; nameEn: string };
    layoutId: string;
    seats: {
      seatNumber: string;
      rowNumber: number;
      position: number;
      side: string;
      adjacencyGroup: string;
    }[];
  }[];
}

export interface TripWithdrawnEvent {
  version: 1;
  eventId: string;
  correlationId: string;
  eventType: typeof TRIP_WITHDRAWN_EVENT_KEY;
  occurredAt: string;
  tripId: string;
  trainId: string;
  serviceDate: string;
}
