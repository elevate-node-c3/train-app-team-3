import { Inject, Injectable } from '@nestjs/common';
import type {
  TripPublishedEvent,
  TripWithdrawnEvent,
} from '@app/contracts';
import {
  TRIP_INVENTORY_REPOSITORY,
  TripAvailabilityQuery,
  TripInventoryRepository,
} from '../domain/repositories/trip-inventory.repository';

@Injectable()
export class TripInventoryService {
  constructor(
    @Inject(TRIP_INVENTORY_REPOSITORY)
    private readonly repository: TripInventoryRepository,
  ) {}

  applyPublication(event: TripPublishedEvent) {
    return this.repository.applyPublication(event);
  }

  closeTrip(event: TripWithdrawnEvent) {
    return this.repository.closeTrip(event);
  }

  getAvailability(query: TripAvailabilityQuery) {
    return this.repository.getAvailability(query);
  }
}
