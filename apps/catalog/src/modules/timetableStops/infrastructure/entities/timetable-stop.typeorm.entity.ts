import { Check, Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { TimetableOrmEntity } from "../../../timetable/infrastructure/entities/timetable.typeorm.entity";
import { StationOrmEntity } from "../../../stations/infrastructure/entities/stations.typeorm.entity";


@Entity()
@Index(['timeTable', 'stopOrder'], { unique: true })
@Check('CHK_timetable_stop_order_positive', '"stopOrder" > 0')
export class TimeTableStopOrmEntity{

  @PrimaryGeneratedColumn('uuid')
  id!:string;

  
  @Column({ type: 'time', nullable: true })
  arrivalTime!: string | null;


  @Column({ type: 'time', nullable: true })
  departureTime!: string | null;


  @Column()
  stopOrder!:number;


  @ManyToOne(()=>TimetableOrmEntity , (timetable)=>timetable.timeTableStops, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({name:'timetable_id'})
  timeTable!:TimetableOrmEntity;


  @ManyToOne(()=>StationOrmEntity , (station)=>station.timeTableStops, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({name:'station_Id'})
  station!:StationOrmEntity;


  @CreateDateColumn()
  createdAt!:Date;


  @UpdateDateColumn()
  updatedAt!:Date;

}