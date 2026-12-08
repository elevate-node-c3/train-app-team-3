import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity({ name: 'inventory_trip_stops' })
export class InventoryTripStop {
  @PrimaryColumn({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @PrimaryColumn({ type: 'int' })
  position!: number;

  @Column({ name: 'station_id', type: 'uuid' })
  stationId!: string;

  @Column({ name: 'arrival_time', type: 'time', nullable: true })
  arrivalTime!: string | null;

  @Column({ name: 'departure_time', type: 'time', nullable: true })
  departureTime!: string | null;

  @Column({ name: 'arrival_at', type: 'timestamptz', nullable: true })
  arrivalAt!: string | null;

  @Column({ name: 'departure_at', type: 'timestamptz', nullable: true })
  departureAt!: string | null;

  @Column({ name: 'arrival_date', type: 'date', nullable: true })
  arrivalDate!: string | null;

  @Column({ name: 'departure_date', type: 'date', nullable: true })
  departureDate!: string | null;
}
