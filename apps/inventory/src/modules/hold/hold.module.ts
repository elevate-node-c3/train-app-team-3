import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InventoryHold } from './infrastructure/entities/hold.typeorm.entity';
import { HoldController } from './hold.controller';
import { HoldSeatsService } from './application/hold-seats.service';

@Module({
  imports: [TypeOrmModule.forFeature([InventoryHold])],
  controllers: [HoldController],
  providers: [HoldSeatsService],
  exports: [TypeOrmModule],
})
export class HoldModule {}
