import { Module } from '@nestjs/common';
import { AnswerProvider } from './ai/answer-provider';
import { AzureOpenAiProvider } from './ai/azure-openai.provider';
import { OllamaProvider } from './ai/ollama.provider';
import { HearingService } from './ai/hearing.service';
import { SpeechService } from './ai/speech.service';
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
    SpeechService,
    HearingService,
    AzureOpenAiProvider,
    OllamaProvider,
    {
      provide: AnswerProvider,
      inject: [AzureOpenAiProvider, OllamaProvider],
      useFactory: (azure: AzureOpenAiProvider, own: OllamaProvider) => (azure.enabled ? azure : own),
    },
  ],
})
export class AppModule {}
