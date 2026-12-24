import { Module } from '@nestjs/common';
import { AnswerProvider } from './ai/answer-provider';
import { AzureOpenAiProvider } from './ai/azure-openai.provider';
import { AppConfig } from './config';
import { HealthController } from './health.controller';
import { DatabaseService } from './infra/database.service';
import { RedisService } from './infra/redis.service';
import { InterviewsController } from './interviews/interviews.controller';
import { InterviewsRepository } from './interviews/interviews.repository';
import { InterviewsService } from './interviews/interviews.service';

@Module({
  controllers: [InterviewsController, HealthController],
  providers: [
    AppConfig,
    DatabaseService,
    RedisService,
    InterviewsRepository,
    InterviewsService,
    { provide: AnswerProvider, useClass: AzureOpenAiProvider },
  ],
})
export class AppModule {}
