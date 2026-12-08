import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  ChannelModel,
  ConsumeMessage,
  ConfirmChannel,
  connect,
} from 'amqplib';
import {
  DEAD_LETTER_EXCHANGE,
  EVENT_QUEUES,
  EVENTS_EXCHANGE,
} from 'libs/outbox/event-topology';
import type {
  TripPublishedEvent,
  TripWithdrawnEvent,
} from '@app/contracts';
import { TripPublicationRefusedError } from '../../domain/policies/trip-publication.policy';
import { TripInventoryService } from '../../application/trip-inventory.service';

const QUEUE = EVENT_QUEUES.find(
  (eventQueue) => eventQueue.queue === 'inventory.trip-events',
)!;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isTripPublishedEvent(value: unknown): value is TripPublishedEvent {
  if (!isRecord(value)) return false;
  return (
    value.eventType === 'trip-published' &&
    typeof value.eventId === 'string' &&
    typeof value.tripId === 'string' &&
    typeof value.timetableVersion === 'number' &&
    Array.isArray(value.stops) &&
    Array.isArray(value.coaches)
  );
}

function isTripWithdrawnEvent(value: unknown): value is TripWithdrawnEvent {
  return (
    isRecord(value) &&
    value.eventType === 'trip-withdrawn' &&
    typeof value.eventId === 'string' &&
    typeof value.tripId === 'string' &&
    typeof value.occurredAt === 'string'
  );
}

@Injectable()
export class TripEventsConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TripEventsConsumer.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private connecting = false;
  private stopping = false;

  constructor(private readonly inventory: TripInventoryService) {}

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
        this.logger.error('Inventory RabbitMQ connection error', error),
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
      this.logger.error('Could not connect Inventory to RabbitMQ', error);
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
    this.logger.warn('Inventory RabbitMQ connection closed; reconnecting');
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
      this.logger.error('Dead-lettering malformed inventory trip event', error);
      await this.deadLetter(message, channel);
      return;
    }

    try {
      if (isTripPublishedEvent(payload)) {
        await this.inventory.applyPublication(payload);
      } else if (isTripWithdrawnEvent(payload)) {
        await this.inventory.closeTrip(payload);
      } else {
        this.logger.error('Dead-lettering invalid inventory trip event');
        await this.deadLetter(message, channel);
        return;
      }
      channel.ack(message);
    } catch (error) {
      if (error instanceof TripPublicationRefusedError) {
        this.logger.error(
          `Trip publication refused (${error.code}) for trip event ${String(
            (payload as Record<string, unknown>).eventId,
          )}`,
        );
        await this.deadLetter(message, channel);
        return;
      }
      this.logger.error('Inventory trip event processing failed', error);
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
      this.logger.error('Could not dead-letter inventory trip event', error);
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
