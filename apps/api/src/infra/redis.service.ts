import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { createClient } from 'redis';
import { AppConfig } from '../config';
import { MemoryStore } from './memory-store';

/** Redis, or an in-process stand-in when REDIS_URL is "memory". */
@Injectable()
export class RedisService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name);
  private readonly memory?: MemoryStore;
  private readonly client;

  constructor({ redisUrl }: AppConfig) {
    if (redisUrl === 'memory') this.memory = new MemoryStore();
    this.client = createClient({ url: this.memory ? undefined : redisUrl, disableOfflineQueue: true });
    this.client.on('error', (error: Error) => this.logger.warn(`Redis: ${error.message}`));
  }

  onModuleInit() {
    // Not awaited: the site must start, on prepared answers, even when Redis is down.
    if (!this.memory) this.client.connect().catch(() => undefined);
  }

  async ping() {
    return this.memory ? 'PONG' : this.client.ping();
  }

  /** Adds one to a counter that expires after the window, and returns the new count. */
  async increment(key: string, windowSeconds: number): Promise<number> {
    if (this.memory) return this.memory.increment(key, windowSeconds);
    const [count] = await this.client.multi().incr(key).expire(key, windowSeconds, 'NX').exec();
    return Number(count);
  }

  async get(key: string) {
    return this.memory ? this.memory.get(key) : this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number) {
    if (this.memory) this.memory.set(key, value, ttlSeconds);
    else await this.client.set(key, value, { EX: ttlSeconds });
  }

  onApplicationShutdown() {
    if (this.client.isOpen) this.client.destroy();
  }
}
