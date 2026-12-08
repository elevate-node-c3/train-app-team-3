import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTripAvailabilitySnapshots1796500000001
  implements MigrationInterface
{
  name = 'CreateTripAvailabilitySnapshots1796500000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "trip_availability_snapshots" (
        "trip_id" uuid NOT NULL,
        "seat_class_id" uuid NOT NULL,
        "origin_station_id" uuid NOT NULL,
        "destination_station_id" uuid NOT NULL,
        "publication_version" integer NOT NULL,
        "available_seats" integer NOT NULL,
        CONSTRAINT "PK_trip_availability_snapshots"
          PRIMARY KEY
            ("trip_id", "seat_class_id", "origin_station_id", "destination_station_id"),
        CONSTRAINT "CHK_trip_availability_snapshots_count"
          CHECK ("available_seats" >= 0)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "trip_availability_snapshots"`);
  }
}
