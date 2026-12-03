import { DynamicModule, Global, Module } from '@nestjs/common';
import Redis, { RedisOptions } from 'ioredis';
import { CacheService } from './cache.service';

const REDIS_COMMAND_TIMEOUT_MS = 250;

@Global()
@Module({})
export class CacheModule {
    static register(options: RedisOptions): DynamicModule {
        const redisProvider = {
            provide: 'REDIS_CLIENT',
            useFactory: () =>
                new Redis({
                    ...options,
                    commandTimeout:
                        options.commandTimeout ?? REDIS_COMMAND_TIMEOUT_MS,
                    enableOfflineQueue: options.enableOfflineQueue ?? false,
                    maxRetriesPerRequest: options.maxRetriesPerRequest ?? 1,
                }),
        };

        return {
            module: CacheModule,
            providers: [redisProvider, CacheService],
            exports: [redisProvider, CacheService],
        };
    }
}