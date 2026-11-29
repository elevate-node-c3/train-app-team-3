import { MigrationInterface, QueryRunner } from "typeorm";

export class DataSource.ts1795814774053 implements MigrationInterface {
    name = 'DataSource.ts1795814774053'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "outbox_events" ("eventId" uuid NOT NULL, "routingKey" character varying NOT NULL, "payload" character varying NOT NULL, "sentAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2e11b9ee3518231eeea21f93c44" PRIMARY KEY ("eventId"))`);
        await queryRunner.query(`CREATE TABLE "governorate" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying(100) NOT NULL, "name_en" character varying(100) NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_150ba5d64d315649598e6614347" UNIQUE ("name_ar"), CONSTRAINT "UQ_b651af15b6705b1b9fc6ec030b2" UNIQUE ("name_en"), CONSTRAINT "PK_852f1fafdf2b5facb11aedbdf4b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "city" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying(100) NOT NULL, "name_en" character varying(100) NOT NULL, "governorateId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_city_governorate_name_en" UNIQUE ("governorateId", "name_en"), CONSTRAINT "UQ_city_governorate_name_ar" UNIQUE ("governorateId", "name_ar"), CONSTRAINT "PK_b222f51ce26f7e5ca86944a6739" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "station" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying(100) NOT NULL, "name_en" character varying(100) NOT NULL, "address" text NOT NULL, "isActive" boolean NOT NULL DEFAULT true, "cityId" uuid NOT NULL, "alternativeNames" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_173e5c764a0a3270b1632d2e1fd" UNIQUE ("name_ar"), CONSTRAINT "UQ_ec06d52f648a505361ff6bbaf09" UNIQUE ("name_en"), CONSTRAINT "PK_cad1b3e7182ef8df1057b82f6aa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "time_table_stop_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "arrivalTime" TIME, "departureTime" TIME, "stopOrder" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "timetable_id" uuid, "station_Id" uuid, CONSTRAINT "PK_5ec2692284ec24a9a600c89ba91" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "timetable_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "departureTime" TIME NOT NULL, "effectiveFrom" date NOT NULL, "effectiveTo" date NOT NULL, "workingDays" text array NOT NULL, "status" boolean NOT NULL, "publishedAt" TIMESTAMP WITH TIME ZONE, "version" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "train_Id" uuid, CONSTRAINT "PK_565e96f6159692ec827a962a49a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "type_of_train_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying NOT NULL, "name_en" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_94dc3f7226b123f772561458b21" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "train_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "number" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "typeOfTrainId" uuid, CONSTRAINT "UQ_2fd799625740e89ab611ab6577d" UNIQUE ("number"), CONSTRAINT "PK_59199b203f41519b86f58995558" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."layout_seat_side_enum" AS ENUM('LEFT', 'RIGHT')`);
        await queryRunner.query(`CREATE TABLE "layout_seat" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "seatNumber" character varying NOT NULL, "rowNumber" integer NOT NULL, "position" integer NOT NULL, "side" "public"."layout_seat_side_enum" NOT NULL, "adjacencyGroup" character varying(50) NOT NULL, "coachLayout_id" uuid, CONSTRAINT "PK_7ed37442adfa750e3323acb846e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_c9cebdca1da580925f0c34464f" ON "layout_seat" ("coachLayout_id", "rowNumber", "adjacencyGroup", "position") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_a22e9f4cee4fa299ad2879c18c" ON "layout_seat" ("coachLayout_id", "seatNumber") `);
        await queryRunner.query(`CREATE TABLE "coach_layout" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying NOT NULL, "name_en" character varying NOT NULL, "description" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_37aa4fcdc81129644a37875999c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "classes_of_trains_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_ar" character varying NOT NULL, "name_en" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_8b8f8e68668bdc4698a948a3220" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "coach_orm_entity" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "coachNumber" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "train_id" uuid, "classOfTrain_id" uuid, "coachLayout_id" uuid, CONSTRAINT "PK_f8ce2bd48151096aa2bc09a9b88" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_ff87f5ab997d4dec5cb97d00d8" ON "coach_orm_entity" ("train_id", "coachNumber") `);
        await queryRunner.query(`CREATE TYPE "public"."dated_trip_status_enum" AS ENUM('DRAFT', 'PUBLISHED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "dated_trip" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "serviceDate" date NOT NULL, "status" "public"."dated_trip_status_enum" NOT NULL DEFAULT 'DRAFT', "timetableVersion" integer NOT NULL DEFAULT '0', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "train_id" uuid NOT NULL, "timetable_id" uuid NOT NULL, CONSTRAINT "PK_fc31bc0c9f6c757b07aed6efc8f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_dad5ef2e2dda1a4618e39bbb2f" ON "dated_trip" ("train_id", "serviceDate") `);
        await queryRunner.query(`CREATE TABLE "trip_coach" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "position" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "dated_trip_id" uuid NOT NULL, "coach_id" uuid NOT NULL, CONSTRAINT "PK_3444657e7a4f2656b9d6aef5ca3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_6f06b75fde7678baf4afbe36d4" ON "trip_coach" ("dated_trip_id", "coach_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_d6f701cd2eaec91abd82cd758f" ON "trip_coach" ("dated_trip_id", "position") `);
        await queryRunner.query(`CREATE TABLE "fare" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "priceInPiasters" integer NOT NULL, "effectiveFrom" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "train_id" uuid NOT NULL, "train_class_id" uuid NOT NULL, "origin_station_id" uuid NOT NULL, "destination_station_id" uuid NOT NULL, CONSTRAINT "CHK_fare_distinct_stations" CHECK ("origin_station_id" <> "destination_station_id"), CONSTRAINT "CHK_fare_price_positive" CHECK ("priceInPiasters" > 0), CONSTRAINT "PK_f2249d0689450674b6a1d50ab1c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_92ff421b8b65c2337fca5f915b" ON "fare" ("train_id", "train_class_id", "origin_station_id", "destination_station_id", "effectiveFrom") `);
        await queryRunner.query(`CREATE TABLE "dated_trip_stop" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "position" integer NOT NULL, "arrivalTime" TIME, "departureTime" TIME, "arrival_at" TIMESTAMP WITH TIME ZONE, "departure_at" TIMESTAMP WITH TIME ZONE, "arrival_date" date, "departure_date" date, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "dated_trip_id" uuid NOT NULL, "station_id" uuid NOT NULL, CONSTRAINT "CHK_dated_trip_stop_position" CHECK ("position" > 0), CONSTRAINT "PK_f757b9fa316b2c26e4809f27388" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_59ef97b388d6723ffe406f46d8" ON "dated_trip_stop" ("dated_trip_id", "position") `);
        await queryRunner.query(`ALTER TABLE "city" ADD CONSTRAINT "FK_088f00a21d73737fc50a561e6fb" FOREIGN KEY ("governorateId") REFERENCES "governorate"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "station" ADD CONSTRAINT "FK_6bdce757e152974ab2902ff6a72" FOREIGN KEY ("cityId") REFERENCES "city"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "time_table_stop_orm_entity" ADD CONSTRAINT "FK_0e52d74d1bc2c0317bb0c0a2476" FOREIGN KEY ("timetable_id") REFERENCES "timetable_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "time_table_stop_orm_entity" ADD CONSTRAINT "FK_dc5e428b924806f1680b9837fd3" FOREIGN KEY ("station_Id") REFERENCES "station"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "timetable_orm_entity" ADD CONSTRAINT "FK_a5ec4ed564a2e9c469cf83c4fb4" FOREIGN KEY ("train_Id") REFERENCES "train_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "train_orm_entity" ADD CONSTRAINT "FK_daa511ee722852619a0e2d9b3ef" FOREIGN KEY ("typeOfTrainId") REFERENCES "type_of_train_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "layout_seat" ADD CONSTRAINT "FK_643ebb4ad6d2aabd5c1de59bc78" FOREIGN KEY ("coachLayout_id") REFERENCES "coach_layout"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" ADD CONSTRAINT "FK_64112836783e93fe3f375c97bc2" FOREIGN KEY ("train_id") REFERENCES "train_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" ADD CONSTRAINT "FK_5e0b7c3441d28ea6030c21e7cfa" FOREIGN KEY ("classOfTrain_id") REFERENCES "classes_of_trains_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" ADD CONSTRAINT "FK_0ae52a06ee490a68b6a8e602688" FOREIGN KEY ("coachLayout_id") REFERENCES "coach_layout"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "dated_trip" ADD CONSTRAINT "FK_9e3bb11b2a7bab73fe819585ef0" FOREIGN KEY ("train_id") REFERENCES "train_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "dated_trip" ADD CONSTRAINT "FK_ebacd5fb700198e8f4dac5bfdac" FOREIGN KEY ("timetable_id") REFERENCES "timetable_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "trip_coach" ADD CONSTRAINT "FK_02e1f23d3401b46f58682fe659d" FOREIGN KEY ("dated_trip_id") REFERENCES "dated_trip"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "trip_coach" ADD CONSTRAINT "FK_33e8b501ae80f96a29778e499ef" FOREIGN KEY ("coach_id") REFERENCES "coach_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fare" ADD CONSTRAINT "FK_4c677b854a55804f57828cb9df3" FOREIGN KEY ("train_id") REFERENCES "train_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fare" ADD CONSTRAINT "FK_2c81bd6c302a8d2745b54651454" FOREIGN KEY ("train_class_id") REFERENCES "classes_of_trains_orm_entity"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fare" ADD CONSTRAINT "FK_c64f26706d5155422cffd61347d" FOREIGN KEY ("origin_station_id") REFERENCES "station"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fare" ADD CONSTRAINT "FK_8bd9e84d82eb7269ea1815be60d" FOREIGN KEY ("destination_station_id") REFERENCES "station"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "dated_trip_stop" ADD CONSTRAINT "FK_62184303ad4a708718ddd492557" FOREIGN KEY ("dated_trip_id") REFERENCES "dated_trip"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "dated_trip_stop" ADD CONSTRAINT "FK_ebc8af54e125fce2759cec1dcd8" FOREIGN KEY ("station_id") REFERENCES "station"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dated_trip_stop" DROP CONSTRAINT "FK_ebc8af54e125fce2759cec1dcd8"`);
        await queryRunner.query(`ALTER TABLE "dated_trip_stop" DROP CONSTRAINT "FK_62184303ad4a708718ddd492557"`);
        await queryRunner.query(`ALTER TABLE "fare" DROP CONSTRAINT "FK_8bd9e84d82eb7269ea1815be60d"`);
        await queryRunner.query(`ALTER TABLE "fare" DROP CONSTRAINT "FK_c64f26706d5155422cffd61347d"`);
        await queryRunner.query(`ALTER TABLE "fare" DROP CONSTRAINT "FK_2c81bd6c302a8d2745b54651454"`);
        await queryRunner.query(`ALTER TABLE "fare" DROP CONSTRAINT "FK_4c677b854a55804f57828cb9df3"`);
        await queryRunner.query(`ALTER TABLE "trip_coach" DROP CONSTRAINT "FK_33e8b501ae80f96a29778e499ef"`);
        await queryRunner.query(`ALTER TABLE "trip_coach" DROP CONSTRAINT "FK_02e1f23d3401b46f58682fe659d"`);
        await queryRunner.query(`ALTER TABLE "dated_trip" DROP CONSTRAINT "FK_ebacd5fb700198e8f4dac5bfdac"`);
        await queryRunner.query(`ALTER TABLE "dated_trip" DROP CONSTRAINT "FK_9e3bb11b2a7bab73fe819585ef0"`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" DROP CONSTRAINT "FK_0ae52a06ee490a68b6a8e602688"`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" DROP CONSTRAINT "FK_5e0b7c3441d28ea6030c21e7cfa"`);
        await queryRunner.query(`ALTER TABLE "coach_orm_entity" DROP CONSTRAINT "FK_64112836783e93fe3f375c97bc2"`);
        await queryRunner.query(`ALTER TABLE "layout_seat" DROP CONSTRAINT "FK_643ebb4ad6d2aabd5c1de59bc78"`);
        await queryRunner.query(`ALTER TABLE "train_orm_entity" DROP CONSTRAINT "FK_daa511ee722852619a0e2d9b3ef"`);
        await queryRunner.query(`ALTER TABLE "timetable_orm_entity" DROP CONSTRAINT "FK_a5ec4ed564a2e9c469cf83c4fb4"`);
        await queryRunner.query(`ALTER TABLE "time_table_stop_orm_entity" DROP CONSTRAINT "FK_dc5e428b924806f1680b9837fd3"`);
        await queryRunner.query(`ALTER TABLE "time_table_stop_orm_entity" DROP CONSTRAINT "FK_0e52d74d1bc2c0317bb0c0a2476"`);
        await queryRunner.query(`ALTER TABLE "station" DROP CONSTRAINT "FK_6bdce757e152974ab2902ff6a72"`);
        await queryRunner.query(`ALTER TABLE "city" DROP CONSTRAINT "FK_088f00a21d73737fc50a561e6fb"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_59ef97b388d6723ffe406f46d8"`);
        await queryRunner.query(`DROP TABLE "dated_trip_stop"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_92ff421b8b65c2337fca5f915b"`);
        await queryRunner.query(`DROP TABLE "fare"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d6f701cd2eaec91abd82cd758f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6f06b75fde7678baf4afbe36d4"`);
        await queryRunner.query(`DROP TABLE "trip_coach"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_dad5ef2e2dda1a4618e39bbb2f"`);
        await queryRunner.query(`DROP TABLE "dated_trip"`);
        await queryRunner.query(`DROP TYPE "public"."dated_trip_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ff87f5ab997d4dec5cb97d00d8"`);
        await queryRunner.query(`DROP TABLE "coach_orm_entity"`);
        await queryRunner.query(`DROP TABLE "classes_of_trains_orm_entity"`);
        await queryRunner.query(`DROP TABLE "coach_layout"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a22e9f4cee4fa299ad2879c18c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c9cebdca1da580925f0c34464f"`);
        await queryRunner.query(`DROP TABLE "layout_seat"`);
        await queryRunner.query(`DROP TYPE "public"."layout_seat_side_enum"`);
        await queryRunner.query(`DROP TABLE "train_orm_entity"`);
        await queryRunner.query(`DROP TABLE "type_of_train_orm_entity"`);
        await queryRunner.query(`DROP TABLE "timetable_orm_entity"`);
        await queryRunner.query(`DROP TABLE "time_table_stop_orm_entity"`);
        await queryRunner.query(`DROP TABLE "station"`);
        await queryRunner.query(`DROP TABLE "city"`);
        await queryRunner.query(`DROP TABLE "governorate"`);
        await queryRunner.query(`DROP TABLE "outbox_events"`);
    }

}
