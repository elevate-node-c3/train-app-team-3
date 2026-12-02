import { Injectable, Inject, Logger, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";

export type CacheValue =
  | string
  | number
  | boolean
  | Record<string, unknown>
  | unknown[]
  | null;

type RedisResult<T> = { ok: true; value: T } | { ok: false };

const TTL_JITTER_RATIO = 0.1;

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private hasLoggedRedisFailure = false;

  constructor(@Inject("REDIS_CLIENT") private readonly redis: Redis) {}

  async get<T = string | null>(key: string): Promise<T | null> {
    const result = await this.runRedis("get", () => this.redis.get(key));
    if (!result.ok) {
      return null;
    }

    const rawValue = result.value;
    if (rawValue === null) {
      return null;
    }

    try {
      return JSON.parse(rawValue) as T;
    } catch {
      return rawValue as T;
    }
  }

  async set(
    key: string,
    value: CacheValue,
    ttlSeconds: number,
  ): Promise<"OK" | null> {
    if (!Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
      throw new RangeError("Cache TTL must be a positive finite number.");
    }

    const stringValue =
      typeof value === "string" ? value : JSON.stringify(value ?? "");
    const jitteredTtl = Math.max(
      1,
      Math.ceil(
        ttlSeconds *
          (1 - TTL_JITTER_RATIO + Math.random() * 2 * TTL_JITTER_RATIO),
      ),
    );

    const result = await this.runRedis("set", () =>
      this.redis.set(key, stringValue, "EX", jitteredTtl),
    );

    return result.ok ? result.value : null;
  }

  async del(key: string): Promise<number | null> {
    const result = await this.runRedis("delete", () => this.redis.del(key));
    return result.ok ? result.value : null;
  }

  async getEpoch(namespace: string): Promise<number | null> {
    const result = await this.runRedis("read epoch", () =>
      this.redis.get(this.epochKey(namespace)),
    );
    if (!result.ok) {
      return null;
    }

    if (result.value === null) {
      return 0;
    }

    const epoch = Number(result.value);
    if (!Number.isSafeInteger(epoch) || epoch < 0) {
      this.logRedisFailure("read epoch", "invalid epoch value");
      return null;
    }

    return epoch;
  }

  async bumpEpoch(namespace: string): Promise<number | null> {
    const result = await this.runRedis("increment epoch", () =>
      this.redis.incr(this.epochKey(namespace)),
    );
    return result.ok ? result.value : null;
  }

  async getTTL(key: string): Promise<number | null> {
    const result = await this.runRedis("read TTL", () => this.redis.ttl(key));
    if (!result.ok) {
      return null;
    }

    const ttlSeconds = result.value;
    if (ttlSeconds <= 0) {
      return 0;
    }
    return ttlSeconds * 1000;
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }

  private epochKey(namespace: string): string {
    return `cache:epoch:${namespace}`;
  }

  private async runRedis<T>(
    operation: string,
    command: () => Promise<T>,
  ): Promise<RedisResult<T>> {
    try {
      const value = await command();
      this.hasLoggedRedisFailure = false;
      return { ok: true, value };
    } catch (error) {
      this.logRedisFailure(operation, error);
      return { ok: false };
    }
  }

  private logRedisFailure(operation: string, error: unknown): void {
    if (this.hasLoggedRedisFailure) {
      return;
    }

    this.hasLoggedRedisFailure = true;
    const detail = error instanceof Error ? error.message : String(error);
    this.logger.warn(
      `Redis cache degraded; bypassing cache after ${operation} failure: ${detail}`,
    );
  }
}
