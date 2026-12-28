import { HttpException, Injectable, PayloadTooLargeException, ServiceUnavailableException } from '@nestjs/common';
import type { IncomingMessage } from 'node:http';
import { AppConfig } from '../config';
import { RedisService } from '../infra/redis.service';

/** 25 seconds of 16-bit mono sound at 16 kHz. */
const MOST_BYTES = 25 * 16_000 * 2;
/** Pieces of a sentence come about twice a second while somebody talks. */
const PER_10_MIN = 1500;
const AT_ONCE = 6;

/** Turns what a visitor says into words on our own server, for browsers that can't do it themselves. Nothing is kept. */
@Injectable()
export class HearingService {
  private now = 0;

  constructor(
    private readonly config: AppConfig,
    private readonly redis: RedisService,
  ) {}

  async ready() {
    if (!this.config.voiceUrl) return false;
    return fetch(`${this.config.voiceUrl}/hear`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
  }

  async hear(sound: IncomingMessage, visitor: string): Promise<string> {
    const count = await this.redis.increment(`hear:${visitor}`, 600).catch(() => 0);
    if (count > PER_10_MIN) throw new HttpException('I need a short break. Please try again in a few minutes.', 429);
    if (!this.config.voiceUrl || this.now >= AT_ONCE) throw new ServiceUnavailableException();
    this.now++;
    try {
      const pieces: Buffer[] = [];
      let size = 0;
      for await (const piece of sound as AsyncIterable<Buffer>) {
        if ((size += piece.length) > MOST_BYTES) throw new PayloadTooLargeException();
        pieces.push(piece);
      }
      const response = await fetch(`${this.config.voiceUrl}/hear`, { method: 'POST', body: Buffer.concat(pieces), signal: AbortSignal.timeout(10_000) }).catch(() => undefined);
      if (!response?.ok) throw new ServiceUnavailableException();
      return ((await response.json()) as { text: string }).text;
    } finally {
      this.now--;
    }
  }
}
