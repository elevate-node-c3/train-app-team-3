import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CreateCoachClassDto } from './application/dtos/create-coach-class.dto';
import { UpdateCoachClassDto } from './application/dtos/update-coach-class.dto';
import { CoachClass } from './domain/entities/coach-class.entity';
import {
  COACH_CLASS_REPOSITORY,
  CoachClassRepository,
} from './domain/repositories/coach-class.repository';

@Injectable()
export class CoachClassesService {
  constructor(
    @Inject(COACH_CLASS_REPOSITORY)
    private readonly repository: CoachClassRepository,
  ) {}

  create(dto: CreateCoachClassDto) {
    const now = new Date();
    return this.repository.save(
      new CoachClass(randomUUID(), dto.name_ar, dto.name_en, now, now),
    );
  }

  findAll() {
    return this.repository.findAll();
  }

  async findOne(id: string) {
    const coachClass = await this.repository.findById(id);

    if (!coachClass) {
      throw new NotFoundException('Coach class not found');
    }

    return coachClass;
  }

  async update(id: string, dto: UpdateCoachClassDto) {
    const coachClass = await this.findOne(id);
    coachClass.name_ar = dto.name_ar ?? coachClass.name_ar;
    coachClass.name_en = dto.name_en ?? coachClass.name_en;
    coachClass.updatedAt = new Date();
    await this.repository.save(coachClass);
    return coachClass;
  }

  async remove(id: string) {
    const deleted = await this.repository.delete(id);

    if (!deleted) {
      throw new NotFoundException('Coach class not found');
    }

    return { message: 'Coach class deleted successfully' };
  }
}