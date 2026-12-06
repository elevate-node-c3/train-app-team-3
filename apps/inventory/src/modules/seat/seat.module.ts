import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryCoach } from './infrastructure/entities/inventory-coach.typeorm.entity';
import { InventorySeat } from './infrastructure/entities/inventory-seat.typeorm.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InventoryCoach, InventorySeat])],
  exports: [TypeOrmModule],
})
export class SeatModule {}
