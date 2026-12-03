import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoachClassOrmEntity } from './infrastructure/entities/coach-class.typeorm.entity';
import { CoachClassesController } from './coach-classes.controller';
import { CoachClassesService } from './coach-classes.service';
import { COACH_CLASS_REPOSITORY } from './domain/repositories/coach-class.repository';
import { TypeOrmCoachClassRepository } from './infrastructure/repositories/coach-classes.typeorm.repository';

@Module({
  imports: [TypeOrmModule.forFeature([CoachClassOrmEntity])],
  controllers: [CoachClassesController],
  providers: [
    { provide: COACH_CLASS_REPOSITORY, useClass: TypeOrmCoachClassRepository },
    CoachClassesService,
  ],
  exports: [CoachClassesService],
})
export class CoachClassesModule {}