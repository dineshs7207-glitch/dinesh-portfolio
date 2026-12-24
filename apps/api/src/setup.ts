import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Shared by main.ts and the tests, so both run the same app. */
export function setup<T extends INestApplication>(app: T): T {
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();
  return app;
}
