import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateInventoryOutboxTable1796500000001
  implements MigrationInterface
{
  name = 'CreateInventoryOutboxTable1796500000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "outbox_events" (
        "eventId" uuid NOT NULL,
        "routingKey" character varying NOT NULL,
        "payload" character varying NOT NULL,
        "sentAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_outbox_events_eventId" PRIMARY KEY ("eventId")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_outbox_events_sentAt_createdAt" ON "outbox_events" ("sentAt", "createdAt")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_outbox_events_sentAt_createdAt"`);
    await queryRunner.query(`DROP TABLE "outbox_events"`);
  }
}
