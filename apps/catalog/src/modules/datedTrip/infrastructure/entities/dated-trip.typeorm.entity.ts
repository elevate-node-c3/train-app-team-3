import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TrainOrmEntity } from '../../../train/infrastructure/entities/train.typeorm.entity';
import { TimetableOrmEntity } from '../../../timetable/infrastructure/entities/timetable.typeorm.entity';
import { DatedTripStatus } from '../../domain/entities/dated-trip.entity';
import { DatedTripStop } from '../../../dated-trip-stop/infrastructure/entities/dated-trip-stop.typeorm.entity';
import { TripCoach } from '../../../trip-coach/infrastructure/entities/trip-coach.typeorm.entity';

@Entity()
@Index(['train', 'serviceDate'], { unique: true })
export class DatedTrip {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'date' })
  serviceDate!: string;

  @Column({
    type: 'enum',
    enum: DatedTripStatus,
    default: DatedTripStatus.DRAFT,
  })
  status!: DatedTripStatus;

  /** The timetable version this trip was copied from. */
  @Column({ type: 'int', default: 0 })
  timetableVersion!: number;

  @ManyToOne(() => TrainOrmEntity, (train) => train.datedTrips, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'train_id' })
  train!: TrainOrmEntity;

  @ManyToOne(() => TimetableOrmEntity, (timetable) => timetable.datedTrips, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'timetable_id' })
  timetable!: TimetableOrmEntity;

  @OneToMany(() => DatedTripStop, (stop) => stop.datedTrip)
  stops!: DatedTripStop[];

  @OneToMany(() => TripCoach, (tripCoach) => tripCoach.datedTrip)
  tripCoaches!: TripCoach[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}