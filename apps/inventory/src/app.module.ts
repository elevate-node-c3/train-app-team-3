import { Module } from '@nestjs/common';
import { InventoryConfigModule } from './config/config.module';
import { InventoryDatabaseModule } from './database/database.module';
import { TripInventoryModule } from './modules/trip-inventory/trip-inventory.module';

@Module({
  imports: [
    InventoryConfigModule,
    InventoryDatabaseModule,
    TripInventoryModule,
  ],
})
export class AppModule {}
