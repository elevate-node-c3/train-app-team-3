import "reflect-metadata";
import * as dotenv from "dotenv";
import { DataSource } from "typeorm";
import { migrations } from "./migrations";
import { InventoryTrip } from "../modules/trip-inventory/infrastructure/entities/inventory-trip.typeorm.entity";
import { InventoryTripStop } from "../modules/segment/infrastructure/entities/inventory-trip-stop.typeorm.entity";
import { InventoryCoach } from "../modules/seat/infrastructure/entities/inventory-coach.typeorm.entity";
import { InventorySeat } from "../modules/seat/infrastructure/entities/inventory-seat.typeorm.entity";
import { InventoryOccupation } from "../modules/segment/infrastructure/entities/inventory-occupation.typeorm.entity";
import { InventoryProcessedEvent } from "../modules/trip-inventory/infrastructure/entities/inventory-processed-event.typeorm.entity";
import { InventoryTripClosure } from "../modules/trip-inventory/infrastructure/entities/inventory-trip-closure.typeorm.entity";
import { InventoryHold } from "../modules/hold/infrastructure/entities/hold.typeorm.entity";
import { OutboxEvent } from "libs/outbox/outbox.entity";
import { join } from "path";

dotenv.config({ path: join(process.cwd(), "apps/inventory/.env") });

export default new DataSource({
  type: "postgres",
  host: process.env.INVENTORY_DB_HOST ?? "localhost",
  port: Number(process.env.INVENTORY_DB_PORT) || 5432,
  username: process.env.INVENTORY_DB_USER ?? "postgres",
  password: process.env.INVENTORY_DB_PASS ?? "postgres",
  database: process.env.INVENTORY_DB_NAME ?? "inventory_db",
  entities: [
    InventoryTrip,
    InventoryTripStop,
    InventoryCoach,
    InventorySeat,
    InventoryOccupation,
    InventoryProcessedEvent,
    InventoryTripClosure,
    InventoryHold,
    OutboxEvent,
  ],
  migrations,
  synchronize: false,
});
