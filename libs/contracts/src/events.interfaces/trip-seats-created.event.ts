export const TRIP_SEATS_CREATED_EVENT_KEY = 'trip-seats-created' as const;
export const TRIP_PUBLICATION_REFUSED_EVENT_KEY =
  'trip-publication-refused' as const;

export interface TripSeatsCreatedEvent {
  version: 1;
  eventId: string;
  correlationId: string;
  eventType: typeof TRIP_SEATS_CREATED_EVENT_KEY;
  occurredAt: string;
  tripId: string;
  serviceDate: string;
  publicationVersion: number;
  availability: {
    seatClassId: string;
    originStationId: string;
    destinationStationId: string;
    availableSeats: number;
  }[];
}

export interface TripPublicationRefusedEvent {
  version: 1;
  eventId: string;
  correlationId: string;
  eventType: typeof TRIP_PUBLICATION_REFUSED_EVENT_KEY;
  occurredAt: string;
  tripId: string;
  publicationEventId: string;
  publicationVersion: number;
  reasonCode: string;
}
