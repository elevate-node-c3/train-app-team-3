import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TrainOrmEntity } from '../../../train/infrastructure/entities/train.typeorm.entity';
import { StationOrmEntity } from '../../../stations/infrastructure/entities/stations.typeorm.entity';
import { CoachClassOrmEntity } from '../../../coachClass/infrastructure/entities/coach-class.typeorm.entity';

/**
 * One row per (train, class, origin, destination, effectiveFrom). A price change is a NEW row;
 * the fare in force at instant T is the row with the latest effectiveFrom <= T.
 */
@Entity()
@Index(
  ['train', 'coachClass', 'originStation', 'destinationStation', 'effectiveFrom'],
  { unique: true },
)
@Check('CHK_fare_price_positive', '"priceInPiasters" > 0')
@Check('CHK_fare_distinct_stations', '"origin_station_id" <> "destination_station_id"')
export class Fare {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'int' })
  priceInPiasters!: number;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  effectiveFrom!: Date;

  @ManyToOne(() => TrainOrmEntity, (train) => train.fares, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'train_id' })
  train!: TrainOrmEntity;

  @ManyToOne(() => CoachClassOrmEntity, (coachClass) => coachClass.fares, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'train_class_id' })
  coachClass!: CoachClassOrmEntity;

  @ManyToOne(() => StationOrmEntity, (station) => station.faresAsOrigin, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'origin_station_id' })
  originStation!: StationOrmEntity;

  @ManyToOne(() => StationOrmEntity, (station) => station.faresAsDestination, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'destination_station_id' })
  destinationStation!: StationOrmEntity;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}