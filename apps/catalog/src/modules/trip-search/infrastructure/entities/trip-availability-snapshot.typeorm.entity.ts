import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'trip_availability_snapshots' })
export class TripAvailabilitySnapshot {
  @PrimaryColumn({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @PrimaryColumn({ name: 'seat_class_id', type: 'uuid' })
  seatClassId!: string;

  @PrimaryColumn({ name: 'origin_station_id', type: 'uuid' })
  originStationId!: string;

  @PrimaryColumn({ name: 'destination_station_id', type: 'uuid' })
  destinationStationId!: string;

  @Column({ name: 'publication_version', type: 'int' })
  publicationVersion!: number;

  @Column({ name: 'available_seats', type: 'int' })
  availableSeats!: number;
}
