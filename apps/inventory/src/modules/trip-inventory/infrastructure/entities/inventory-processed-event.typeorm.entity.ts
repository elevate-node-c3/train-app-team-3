import { CreateDateColumn, Entity, PrimaryColumn, Column } from 'typeorm';

@Entity({ name: 'inventory_processed_events' })
export class InventoryProcessedEvent {
  @PrimaryColumn({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @Column({ name: 'event_type', type: 'varchar', length: 100 })
  eventType!: string;

  @Column({ type: 'varchar', length: 100 })
  outcome!: string;

  @CreateDateColumn({ name: 'processed_at', type: 'timestamptz' })
  processedAt!: Date;
}
