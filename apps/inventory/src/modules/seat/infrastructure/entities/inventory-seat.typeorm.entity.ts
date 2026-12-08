import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'inventory_seats' })
@Index(['coachId', 'seatNumber'], { unique: true })
@Index(['coachId', 'rowNumber', 'adjacencyGroup', 'position'], { unique: true })
export class InventorySeat {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @Column({ name: 'coach_id', type: 'uuid' })
  coachId!: string;

  @Column({ name: 'seat_number', type: 'varchar' })
  seatNumber!: string;

  @Column({ name: 'row_number', type: 'int' })
  rowNumber!: number;

  @Column({ type: 'int' })
  position!: number;

  @Column({ type: 'varchar', length: 5 })
  side!: string;

  @Column({ name: 'adjacency_group', type: 'varchar', length: 50 })
  adjacencyGroup!: string;
}
