import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { TrainOrmEntity } from "../../../train/infrastructure/entities/train.typeorm.entity";
import { CoachLayout } from "../../../coachLayout/infrastructure/entities/coach-layout.typeorm.entity";
import { CoachClassOrmEntity } from "../../../coachClass/infrastructure/entities/coach-class.typeorm.entity";
import { TripCoach } from "../../../trip-coach/infrastructure/entities/trip-coach.typeorm.entity";


@Entity()
@Index(['train', 'coachNumber'], { unique: true })
export class CoachOrmEntity{

  @PrimaryGeneratedColumn('uuid')
  id!:string;

  @Column()
  coachNumber!:number;


  @ManyToOne(() => TrainOrmEntity, (train) => train.coaches)
  @JoinColumn({ name: 'train_id' })
  train!: TrainOrmEntity;


  @ManyToOne(() => CoachClassOrmEntity, (coachClass) => coachClass.coaches)
  @JoinColumn({ name: 'classOfTrain_id' })
  coachClass!: CoachClassOrmEntity;


  @ManyToOne(() => CoachLayout, (coachLayout) => coachLayout.coaches)
  @JoinColumn({ name: 'coachLayout_id' })
  coachLayout!: CoachLayout;

  @OneToMany(() => TripCoach, (tripCoach) => tripCoach.coach)
  tripCoaches!: TripCoach[];


  @CreateDateColumn()
  createdAt!:Date


  @UpdateDateColumn()
  updatedAt!:Date

}