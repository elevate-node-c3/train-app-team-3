import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export enum InventoryOccupationStatus {
  HELD = 'HELD',
  SOLD = 'SOLD',
  RELEASED = 'RELEASED',
  EXPIRED = 'EXPIRED',
}

@Entity({ name: 'inventory_occupations' })
@Index('IDX_inventory_occupations_trip_seat', ['tripId', 'seatId'])
export class InventoryOccupation {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @Column({ name: 'seat_id', type: 'uuid' })
  seatId!: string;

  @Column({ name: 'passenger_id', type: 'uuid', nullable: true })
  passengerId!: string | null;

  @Column({ name: 'hold_id', type: 'uuid', nullable: true })
  holdId!: string | null;

  @Column({ name: 'segment_range', type: 'int4range' })
  segmentRange!: string;

  @Column({ type: 'varchar', length: 10 })
  status!: InventoryOccupationStatus;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt!: Date | null;
}
