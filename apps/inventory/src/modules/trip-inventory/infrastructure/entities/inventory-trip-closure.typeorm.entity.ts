import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity({ name: 'inventory_trip_closures' })
export class InventoryTripClosure {
  @PrimaryColumn({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @Column({ name: 'event_id', type: 'uuid', unique: true })
  eventId!: string;

  @Column({ name: 'closed_at', type: 'timestamptz' })
  closedAt!: Date;
}
