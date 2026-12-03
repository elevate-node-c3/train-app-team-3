import { CoachClass } from '../entities/coach-class.entity';

export interface CoachClassRepository {
  save(coachClass: CoachClass): Promise<CoachClass>;
  findAll(): Promise<CoachClass[]>;
  findById(id: string): Promise<CoachClass | null>;
  delete(id: string): Promise<boolean>;
}

export const COACH_CLASS_REPOSITORY = Symbol('COACH_CLASS_REPOSITORY');
