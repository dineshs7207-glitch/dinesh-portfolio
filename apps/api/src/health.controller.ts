import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AnswerProvider } from './ai/answer-provider';
import { DatabaseService } from './infra/database.service';
import { RedisService } from './infra/redis.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly ai: AnswerProvider,
  ) {}

  /** Fails (500) without the database. Redis and the AI only degrade the site, so they are reported, not required. */
  @Get()
  async check() {
    await this.db.query('SELECT 1');
    const redis = await this.redis.ping().then(() => true, () => false);
    return { status: 'ok', redis, ai: this.ai.enabled };
  }
}
