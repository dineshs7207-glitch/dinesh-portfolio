import { Module } from '@nestjs/common';
import { AdminController, SignInController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { AlertService } from './admin/alert.service';
import { AnswerProvider } from './ai/answer-provider';
import { AzureOpenAiProvider } from './ai/azure-openai.provider';
import { OllamaProvider } from './ai/ollama.provider';
import { HearingService } from './ai/hearing.service';
import { SpeechService } from './ai/speech.service';
import { BookingController, BookingSettingsController } from './booking/booking.controller';
import { BookingService } from './booking/booking.service';
import { BrowserService } from './computers/browser.service';
import { ComputersController, LaptopController } from './computers/computers.controller';
import { LaptopService } from './computers/laptop.service';
import { CityController } from './city/city.controller';
import { CityService } from './city/city.service';
import { AppConfig } from './config';
import { ContentController } from './content/content.controller';
import { ContentService } from './content/content.service';
import { HealthController } from './health.controller';
import { DatabaseService } from './infra/database.service';
import { GeoService } from './infra/geo.service';
import { RedisService } from './infra/redis.service';
import { InterviewsController } from './interviews/interviews.controller';
import { InterviewsRepository } from './interviews/interviews.repository';
import { InterviewsService } from './interviews/interviews.service';
import { OfficeController } from './office/office.controller';
import { OfficeService } from './office/office.service';
import { WeatherService } from './office/weather.service';
import { TeamService } from './team/team.service';
import { VisitsController } from './visits/visits.controller';
import { VisitsService } from './visits/visits.service';
import { VaultController } from './vault/vault.controller';
import { VaultService } from './vault/vault.service';
import { ZivaController } from './ziva/ziva.controller';
import { ZivaService } from './ziva/ziva.service';

@Module({
  controllers: [InterviewsController, HealthController, ContentController, VisitsController, SignInController, AdminController, ZivaController, OfficeController, VaultController, ComputersController, LaptopController, BookingController, BookingSettingsController, CityController],
  providers: [
    AppConfig,
    DatabaseService,
    RedisService,
    GeoService,
    ContentService,
    VisitsService,
    AlertService,
    AdminService,
    VaultService,
    LaptopService,
    BrowserService,
    InterviewsRepository,
    InterviewsService,
    SpeechService,
    ZivaService,
    OfficeService,
    TeamService,
    WeatherService,
    BookingService,
    CityService,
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
