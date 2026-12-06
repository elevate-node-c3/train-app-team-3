import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryOccupation } from './infrastructure/entities/inventory-occupation.typeorm.entity';
import { InventoryTripStop } from './infrastructure/entities/inventory-trip-stop.typeorm.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([InventoryTripStop, InventoryOccupation]),
  ],
  exports: [TypeOrmModule],
})
export class SegmentModule {}
