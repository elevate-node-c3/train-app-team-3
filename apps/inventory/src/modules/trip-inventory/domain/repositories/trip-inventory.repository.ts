import type {
  TripPublishedEvent,
  TripWithdrawnEvent,
} from '@app/contracts';

export type PublicationResult =
  | { kind: 'applied' }
  | { kind: 'ignored' }
  | { kind: 'duplicate' }
  | { kind: 'refused'; reasonCode: string };

export interface TripAvailabilityQuery {
  tripIds: string[];
  seatClassId: string;
  originStationId: string;
  destinationStationId: string;
}

export const TRIP_INVENTORY_REPOSITORY = Symbol('TRIP_INVENTORY_REPOSITORY');

export interface TripInventoryRepository {
  applyPublication(event: TripPublishedEvent): Promise<PublicationResult>;
  closeTrip(event: TripWithdrawnEvent): Promise<void>;
  getAvailability(query: TripAvailabilityQuery): Promise<Map<string, number>>;
}
