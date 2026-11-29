import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoachClass } from '../../domain/entities/coach-class.entity';
import { CoachClassRepository } from '../../domain/repositories/coach-class.repository';
import { CoachClassOrmEntity } from '../entities/coach-class.typeorm.entity';
import { CoachClassMapper } from '../mapper/coach-class.mapper';

@Injectable()
export class TypeOrmCoachClassRepository implements CoachClassRepository {
  constructor(
    @InjectRepository(CoachClassOrmEntity)
    private readonly repository: Repository<CoachClassOrmEntity>,
  ) {}

  async save(coachClass: CoachClass): Promise<CoachClass> {
    const saved = await this.repository.save(
      CoachClassMapper.toOrmEntity(coachClass),
    );
    return CoachClassMapper.toDomain(saved);
  }

  async findAll(): Promise<CoachClass[]> {
    const coachClasses = await this.repository.find();
    return coachClasses.map(CoachClassMapper.toDomain);
  }

  async findById(id: string): Promise<CoachClass | null> {
    const coachClass = await this.repository.findOneBy({ id });
    return coachClass ? CoachClassMapper.toDomain(coachClass) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}