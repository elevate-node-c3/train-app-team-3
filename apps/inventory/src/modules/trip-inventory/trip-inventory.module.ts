import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutboxModule } from 'libs/outbox/outbox.module';
import { TripInventoryService } from './application/trip-inventory.service';
import { InventoryTrip } from './infrastructure/entities/inventory-trip.typeorm.entity';
import { InventoryProcessedEvent } from './infrastructure/entities/inventory-processed-event.typeorm.entity';
import { InventoryTripClosure } from './infrastructure/entities/inventory-trip-closure.typeorm.entity';
import { TripEventsConsumer } from './infrastructure/messaging/trip-events.consumer';
import { TypeOrmTripInventoryRepository } from './infrastructure/repositories/typeorm-trip-inventory.repository';
import { TRIP_INVENTORY_REPOSITORY } from './domain/repositories/trip-inventory.repository';
import { TripInventoryController } from './trip-inventory.controller';
import { SeatModule } from '../seat/seat.module';
import { SegmentModule } from '../segment/segment.module';
import { HoldModule } from '../hold/hold.module';

@Module({
  imports: [
    OutboxModule,
    SeatModule,
    SegmentModule,
    HoldModule,
    TypeOrmModule.forFeature([
      InventoryTrip,
      InventoryProcessedEvent,
      InventoryTripClosure,
    ]),
  ],
  controllers: [TripInventoryController],
  providers: [
    {
      provide: TRIP_INVENTORY_REPOSITORY,
      useClass: TypeOrmTripInventoryRepository,
    },
    TripInventoryService,
    TripEventsConsumer,
  ],
})
export class TripInventoryModule {}
