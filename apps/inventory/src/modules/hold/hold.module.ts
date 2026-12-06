import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryHold } from './infrastructure/entities/hold.typeorm.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InventoryHold])],
  exports: [TypeOrmModule],
})
export class HoldModule {}
