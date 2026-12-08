import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { migrations } from './migrations';
import { InventoryTrip } from '../modules/trip-inventory/infrastructure/entities/inventory-trip.typeorm.entity';
import { InventoryTripStop } from '../modules/segment/infrastructure/entities/inventory-trip-stop.typeorm.entity';
import { InventoryCoach } from '../modules/seat/infrastructure/entities/inventory-coach.typeorm.entity';
import { InventorySeat } from '../modules/seat/infrastructure/entities/inventory-seat.typeorm.entity';
import { InventoryOccupation } from '../modules/segment/infrastructure/entities/inventory-occupation.typeorm.entity';
import { InventoryProcessedEvent } from '../modules/trip-inventory/infrastructure/entities/inventory-processed-event.typeorm.entity';
import { InventoryTripClosure } from '../modules/trip-inventory/infrastructure/entities/inventory-trip-closure.typeorm.entity';
import { InventoryHold } from '../modules/hold/infrastructure/entities/hold.typeorm.entity';
import { OutboxEvent } from 'libs/outbox/outbox.entity';

const inventoryEntities = [
  InventoryTrip,
  InventoryTripStop,
  InventoryCoach,
  InventorySeat,
  InventoryOccupation,
  InventoryProcessedEvent,
  InventoryTripClosure,
  InventoryHold,
  OutboxEvent,
];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('inventory.database.host'),
        port: config.get<number>('inventory.database.port'),
        username: config.get<string>('inventory.database.username'),
        password: config.get<string>('inventory.database.password'),
        database: config.get<string>('inventory.database.name'),
        entities: inventoryEntities,
        migrations,
        synchronize: false,
        migrationsRun: true,
      }),
    }),
  ],
})
export class InventoryDatabaseModule {}
