import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  ChannelModel,
  ConsumeMessage,
  ConfirmChannel,
  connect,
} from 'amqplib';
import { CacheService } from 'libs/cache/src';
import {
  DEAD_LETTER_EXCHANGE,
  EVENT_QUEUES,
  EVENTS_EXCHANGE,
} from 'libs/outbox/event-topology';
import type {
  TripPublicationRefusedEvent,
  TripSeatsCreatedEvent,
} from '@app/contracts';
import { DataSource } from 'typeorm';

const QUEUE = EVENT_QUEUES.find(
  (eventQueue) => eventQueue.queue === 'catalog.inventory-events',
)!;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isSeatsCreatedEvent(value: unknown): value is TripSeatsCreatedEvent {
  return (
    isRecord(value) &&
    value.eventType === 'trip-seats-created' &&
    typeof value.eventId === 'string' &&
    typeof value.tripId === 'string' &&
    typeof value.publicationVersion === 'number' &&
    Array.isArray(value.availability) &&
    value.availability.every(
      (count) =>
        isRecord(count) &&
        typeof count.seatClassId === 'string' &&
        typeof count.originStationId === 'string' &&
        typeof count.destinationStationId === 'string' &&
        Number.isSafeInteger(count.availableSeats) &&
        Number(count.availableSeats) >= 0,
    )
  );
}

function isRefusedEvent(value: unknown): value is TripPublicationRefusedEvent {
  return (
    isRecord(value) &&
    value.eventType === 'trip-publication-refused' &&
    typeof value.eventId === 'string' &&
    typeof value.tripId === 'string' &&
    typeof value.reasonCode === 'string'
  );
}

@Injectable()
export class InventoryEventsConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(InventoryEventsConsumer.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private connecting = false;
  private stopping = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly cache: CacheService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connectConsumer();
  }

  private async connectConsumer(): Promise<void> {
    if (this.connecting || this.stopping) return;
    this.connecting = true;
    let connection: ChannelModel | undefined;
    try {
      connection = await connect(
        process.env.RABBITMQ_URL ?? 'amqp://localhost:5672',
      );
      const channel = await connection.createConfirmChannel();
      this.connection = connection;
      this.channel = channel;

      connection.on('error', (error) =>
        this.logger.error('Catalog RabbitMQ connection error', error),
      );
      connection.on('close', () => this.handleDisconnect(connection!));
      channel.on('close', () => this.handleDisconnect(connection!));
      await channel.assertExchange(EVENTS_EXCHANGE, 'topic', {
        durable: true,
      });
      await channel.assertExchange(DEAD_LETTER_EXCHANGE, 'direct', {
        durable: true,
      });
      await channel.assertQueue(QUEUE.deadLetterQueue, { durable: true });
      await channel.bindQueue(
        QUEUE.deadLetterQueue,
        DEAD_LETTER_EXCHANGE,
        QUEUE.deadLetterQueue,
      );
      await channel.assertQueue(QUEUE.queue, { durable: true });
      for (const routingKey of QUEUE.routingKeys) {
        await channel.bindQueue(QUEUE.queue, EVENTS_EXCHANGE, routingKey);
      }
      await channel.prefetch(10);
      await channel.consume(
        QUEUE.queue,
        (message) => {
          if (message) void this.process(message, channel);
        },
        { noAck: false },
      );
    } catch (error) {
      this.logger.error('Could not connect Catalog to RabbitMQ', error);
      this.channel = undefined;
      this.connection = undefined;
      await connection?.close().catch(() => {});
      this.scheduleReconnect();
    } finally {
      this.connecting = false;
    }
  }

  private handleDisconnect(connection: ChannelModel): void {
    if (this.connection !== connection || this.stopping) return;
    this.logger.warn('Catalog RabbitMQ connection closed; reconnecting');
    this.connection = undefined;
    this.channel = undefined;
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.stopping || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      void this.connectConsumer();
    }, 1000);
  }

  private async process(
    message: ConsumeMessage,
    channel: ConfirmChannel,
  ): Promise<void> {
    let payload: unknown;
    try {
      payload = JSON.parse(message.content.toString());
    } catch (error) {
      this.logger.error('Dead-lettering malformed inventory availability event', error);
      await this.deadLetter(message, channel);
      return;
    }

    if (isRefusedEvent(payload)) {
      this.logger.error(
        `Inventory refused trip ${payload.tripId} publication: ${payload.reasonCode}`,
      );
      channel.ack(message);
      return;
    }
    if (!isSeatsCreatedEvent(payload)) {
      this.logger.error('Dead-lettering invalid inventory availability event');
      await this.deadLetter(message, channel);
      return;
    }

    try {
      await this.dataSource.transaction(async (manager) => {
        await manager.query(
          `DELETE FROM "trip_availability_snapshots"
           WHERE "trip_id" = $1 AND "publication_version" < $2`,
          [payload.tripId, payload.publicationVersion],
        );
        for (const count of payload.availability) {
          await manager.query(
            `INSERT INTO "trip_availability_snapshots"
               ("trip_id", "seat_class_id", "origin_station_id",
                "destination_station_id", "publication_version", "available_seats")
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT
               ("trip_id", "seat_class_id", "origin_station_id", "destination_station_id")
             DO UPDATE SET
               "publication_version" = EXCLUDED."publication_version",
               "available_seats" = EXCLUDED."available_seats"
             WHERE EXCLUDED."publication_version"
               >= "trip_availability_snapshots"."publication_version"`,
            [
              payload.tripId,
              count.seatClassId,
              count.originStationId,
              count.destinationStationId,
              payload.publicationVersion,
              count.availableSeats,
            ],
          );
        }
      });
      await this.cache.bumpEpoch('trip-search');
      channel.ack(message);
    } catch (error) {
      this.logger.error('Failed to copy inventory availability into Catalog', error);
      channel.nack(message, false, true);
    }
  }

  private async deadLetter(
    message: ConsumeMessage,
    channel: ConfirmChannel,
  ): Promise<void> {
    try {
      channel.publish(
        DEAD_LETTER_EXCHANGE,
        QUEUE.deadLetterQueue,
        message.content,
        {
          persistent: true,
          contentType: message.properties.contentType,
          headers: {
            ...message.properties.headers,
            'x-original-routing-key': message.fields.routingKey,
          },
        },
      );
      await channel.waitForConfirms();
      channel.ack(message);
    } catch (error) {
      this.logger.error('Could not dead-letter Catalog inventory event', error);
      channel.nack(message, false, true);
    }
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    await this.channel?.close();
    await this.connection?.close();
  }
}
