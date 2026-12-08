import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventoryTables1796500000000
  implements MigrationInterface
{
  name = 'CreateInventoryTables1796500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS btree_gist`);
    await queryRunner.query(`
      CREATE TABLE "inventory_trips" (
        "id" uuid NOT NULL,
        "train_id" uuid NOT NULL,
        "train_number" integer NOT NULL,
        "train_type_id" uuid NOT NULL,
        "train_type_name_ar" character varying NOT NULL,
        "train_type_name_en" character varying NOT NULL,
        "timetable_id" uuid NOT NULL,
        "timetable_version" integer NOT NULL,
        "service_date" date NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'PUBLISHED',
        "publication_version" integer NOT NULL,
        "publication_event_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_trips_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_inventory_trips_status" CHECK ("status" IN ('PUBLISHED', 'CLOSED'))
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_trip_stops" (
        "trip_id" uuid NOT NULL,
        "position" integer NOT NULL,
        "station_id" uuid NOT NULL,
        "arrival_time" time,
        "departure_time" time,
        "arrival_at" TIMESTAMP WITH TIME ZONE,
        "departure_at" TIMESTAMP WITH TIME ZONE,
        "arrival_date" date,
        "departure_date" date,
        CONSTRAINT "PK_inventory_trip_stops" PRIMARY KEY ("trip_id", "position"),
        CONSTRAINT "CHK_inventory_trip_stops_position" CHECK ("position" > 0),
        CONSTRAINT "FK_inventory_trip_stops_trip" FOREIGN KEY ("trip_id")
          REFERENCES "inventory_trips"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_coaches" (
        "id" uuid NOT NULL,
        "trip_id" uuid NOT NULL,
        "source_coach_id" uuid NOT NULL,
        "coach_number" integer NOT NULL,
        "position" integer NOT NULL,
        "coach_class_id" uuid NOT NULL,
        "coach_class_name_ar" character varying NOT NULL,
        "coach_class_name_en" character varying NOT NULL,
        "layout_id" uuid NOT NULL,
        CONSTRAINT "PK_inventory_coaches_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_coaches_source" UNIQUE ("trip_id", "source_coach_id"),
        CONSTRAINT "UQ_inventory_coaches_position" UNIQUE ("trip_id", "position"),
        CONSTRAINT "FK_inventory_coaches_trip" FOREIGN KEY ("trip_id")
          REFERENCES "inventory_trips"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_seats" (
        "id" uuid NOT NULL,
        "trip_id" uuid NOT NULL,
        "coach_id" uuid NOT NULL,
        "seat_number" character varying NOT NULL,
        "row_number" integer NOT NULL,
        "position" integer NOT NULL,
        "side" character varying(5) NOT NULL,
        "adjacency_group" character varying(50) NOT NULL,
        CONSTRAINT "PK_inventory_seats_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_inventory_seats_coach_number" UNIQUE ("coach_id", "seat_number"),
        CONSTRAINT "UQ_inventory_seats_adjacency" UNIQUE
          ("coach_id", "row_number", "adjacency_group", "position"),
        CONSTRAINT "FK_inventory_seats_trip" FOREIGN KEY ("trip_id")
          REFERENCES "inventory_trips"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_inventory_seats_coach" FOREIGN KEY ("coach_id")
          REFERENCES "inventory_coaches"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_holds" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "user_id" uuid NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'ACTIVE',
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "extension_used" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_holds_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_inventory_holds_status"
          CHECK ("status" IN ('ACTIVE', 'RELEASED', 'EXPIRED', 'CONFIRMED'))
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_occupations" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "trip_id" uuid NOT NULL,
        "seat_id" uuid NOT NULL,
        "passenger_id" uuid,
        "hold_id" uuid,
        "segment_range" int4range NOT NULL,
        "status" character varying(10) NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE,
        CONSTRAINT "PK_inventory_occupations_id" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_inventory_occupations_status"
          CHECK ("status" IN ('HELD', 'SOLD', 'RELEASED', 'EXPIRED')),
        CONSTRAINT "CHK_inventory_occupations_half_open_range"
          CHECK (lower_inc("segment_range") AND NOT upper_inc("segment_range")
            AND lower("segment_range") < upper("segment_range")),
        CONSTRAINT "FK_inventory_occupations_trip" FOREIGN KEY ("trip_id")
          REFERENCES "inventory_trips"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_inventory_occupations_seat" FOREIGN KEY ("seat_id")
          REFERENCES "inventory_seats"("id") ON DELETE RESTRICT,
        CONSTRAINT "FK_inventory_occupations_hold" FOREIGN KEY ("hold_id")
          REFERENCES "inventory_holds"("id") ON DELETE RESTRICT,
        CONSTRAINT "EX_inventory_occupations_no_overlap" EXCLUDE USING gist
          ("trip_id" WITH =, "seat_id" WITH =, "segment_range" WITH &&)
          WHERE ("status" IN ('HELD', 'SOLD'))
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_processed_events" (
        "event_id" uuid NOT NULL,
        "event_type" character varying(100) NOT NULL,
        "outcome" character varying(100) NOT NULL,
        "processed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_inventory_processed_events_event_id" PRIMARY KEY ("event_id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "inventory_trip_closures" (
        "trip_id" uuid NOT NULL,
        "event_id" uuid NOT NULL,
        "closed_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "PK_inventory_trip_closures_trip_id" PRIMARY KEY ("trip_id"),
        CONSTRAINT "UQ_inventory_trip_closures_event_id" UNIQUE ("event_id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_inventory_occupations_trip_seat" ON "inventory_occupations" ("trip_id", "seat_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_inventory_seats_trip" ON "inventory_seats" ("trip_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_inventory_coaches_trip_class" ON "inventory_coaches" ("trip_id", "coach_class_id")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_inventory_coaches_trip_class"`);
    await queryRunner.query(`DROP INDEX "IDX_inventory_seats_trip"`);
    await queryRunner.query(`DROP INDEX "IDX_inventory_occupations_trip_seat"`);
    await queryRunner.query(`DROP TABLE "inventory_trip_closures"`);
    await queryRunner.query(`DROP TABLE "inventory_processed_events"`);
    await queryRunner.query(`DROP TABLE "inventory_occupations"`);
    await queryRunner.query(`DROP TABLE "inventory_holds"`);
    await queryRunner.query(`DROP TABLE "inventory_seats"`);
    await queryRunner.query(`DROP TABLE "inventory_coaches"`);
    await queryRunner.query(`DROP TABLE "inventory_trip_stops"`);
    await queryRunner.query(`DROP TABLE "inventory_trips"`);
  }
}
