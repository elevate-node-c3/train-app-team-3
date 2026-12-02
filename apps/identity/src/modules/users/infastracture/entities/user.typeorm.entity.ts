import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  OneToMany,
  UpdateDateColumn,
} from "typeorm";
import { PassengerOrmEntity } from "../../../passengers/infrastructure/entities/passenger.typeorm.entity";
import { SessionOrmEntity } from "../../../auth/sessions/infastructure/entities/session.typeorm.entity";

@Entity("users")
export class UserOrmEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  email!: string;

  @Column()
  passwordHash!: string;

  @Column({ default: "ar" })
  lang!: string;

  @Column({ default: false })
  isVerified!: boolean;

  @Column({ nullable: true })
  fullName!: string | null;

  @Column({ nullable: true })
  nationalId!: string | null;

  @Column({ nullable: true })
  phone!: string | null;

  @Column({ nullable: true })
  profileType!: string | null;

  @Column({ nullable: true })
  nationality!: string | null;

  @Column({ default: false })
  isProfileCompleted!: boolean;

  @OneToMany(() => PassengerOrmEntity, (passenger) => passenger.user)
  passengers!: PassengerOrmEntity[];

  @OneToMany(() => SessionOrmEntity, (session) => session.user)
  sessions!: SessionOrmEntity[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
