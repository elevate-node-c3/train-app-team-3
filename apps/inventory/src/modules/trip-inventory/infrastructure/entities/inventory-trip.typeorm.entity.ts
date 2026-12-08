import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
} from 'typeorm';

export enum InventoryTripStatus {
  PUBLISHED = 'PUBLISHED',
  CLOSED = 'CLOSED',
}

@Entity({ name: 'inventory_trips' })
export class InventoryTrip {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'train_id', type: 'uuid' })
  trainId!: string;

  @Column({ name: 'train_number', type: 'int' })
  trainNumber!: number;

  @Column({ name: 'train_type_id', type: 'uuid' })
  trainTypeId!: string;

  @Column({ name: 'train_type_name_ar', type: 'varchar' })
  trainTypeNameAr!: string;

  @Column({ name: 'train_type_name_en', type: 'varchar' })
  trainTypeNameEn!: string;

  @Column({ name: 'timetable_id', type: 'uuid' })
  timetableId!: string;

  @Column({ name: 'timetable_version', type: 'int' })
  timetableVersion!: number;

  @Column({ name: 'service_date', type: 'date' })
  serviceDate!: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: InventoryTripStatus.PUBLISHED,
  })
  status!: InventoryTripStatus;

  @Column({ name: 'publication_version', type: 'int' })
  publicationVersion!: number;

  @Column({ name: 'publication_event_id', type: 'uuid' })
  publicationEventId!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
