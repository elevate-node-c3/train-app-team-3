import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TripAvailabilitySnapshot } from '../entities/trip-availability-snapshot.typeorm.entity';
import {
  TripAvailabilityProvider as TripAvailabilityProviderPort,
} from '../../domain/trip-availability.provider';
import { TripSearchQuery } from '../../domain/trip-search.model';

@Injectable()
export class InventoryAvailabilityProvider
  implements TripAvailabilityProviderPort
{
  constructor(private readonly dataSource: DataSource) {}

  async getAvailability(
    query: TripSearchQuery,
    tripIds: string[],
  ): Promise<Map<string, number>> {
    if (tripIds.length === 0) return new Map();

    const rows = await this.dataSource
      .getRepository(TripAvailabilitySnapshot)
      .createQueryBuilder('snapshot')
      .select('snapshot.tripId', 'tripId')
      .addSelect('snapshot.availableSeats', 'availableSeats')
      .where('snapshot.tripId IN (:...tripIds)', { tripIds })
      .andWhere('snapshot.seatClassId = :seatClassId', {
        seatClassId: query.seatClassId,
      })
      .andWhere('snapshot.originStationId = :originStationId', {
        originStationId: query.originStationId,
      })
      .andWhere('snapshot.destinationStationId = :destinationStationId', {
        destinationStationId: query.destinationStationId,
      })
      .getRawMany<{ tripId: string; availableSeats: string }>();

    return new Map(
      rows.map((row) => {
        const availableSeats = Number(row.availableSeats);
        if (!Number.isSafeInteger(availableSeats) || availableSeats < 0) {
          throw new Error('Inventory availability snapshot has an invalid count');
        }
        return [row.tripId, availableSeats];
      }),
    );
  }
}
