import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'inventory_coaches' })
@Index(['tripId', 'sourceCoachId'], { unique: true })
@Index(['tripId', 'position'], { unique: true })
export class InventoryCoach {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'trip_id', type: 'uuid' })
  tripId!: string;

  @Column({ name: 'source_coach_id', type: 'uuid' })
  sourceCoachId!: string;

  @Column({ name: 'coach_number', type: 'int' })
  coachNumber!: number;

  @Column({ type: 'int' })
  position!: number;

  @Column({ name: 'coach_class_id', type: 'uuid' })
  coachClassId!: string;

  @Column({ name: 'coach_class_name_ar', type: 'varchar' })
  coachClassNameAr!: string;

  @Column({ name: 'coach_class_name_en', type: 'varchar' })
  coachClassNameEn!: string;

  @Column({ name: 'layout_id', type: 'uuid' })
  layoutId!: string;
}
