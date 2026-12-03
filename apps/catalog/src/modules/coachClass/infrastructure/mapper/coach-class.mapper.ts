import { CoachClass } from '../../domain/entities/coach-class.entity';
import { CoachClassOrmEntity } from '../entities/coach-class.typeorm.entity';

export class CoachClassMapper {
  static toDomain(entity: CoachClassOrmEntity): CoachClass {
    return new CoachClass(
      entity.id,
      entity.name_ar,
      entity.name_en,
      entity.createdAt,
      entity.updatedAt,
    );
  }

  static toOrmEntity(coachClass: CoachClass): CoachClassOrmEntity {
    const entity = new CoachClassOrmEntity();
    entity.id = coachClass.id;
    entity.name_ar = coachClass.name_ar;
    entity.name_en = coachClass.name_en;
    entity.createdAt = coachClass.createdAt;
    entity.updatedAt = coachClass.updatedAt;
    return entity;
  }
}
