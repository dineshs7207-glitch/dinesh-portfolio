import { INestApplication, ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';

/** Shared by main.ts and the tests, so both run the same app. */
export function setup<T extends INestApplication>(app: T): T {
  app.setGlobalPrefix('api/v1');
  // The owner's edits and pictures are larger than what visitors send. The web server in front has its own, tighter limits.
  const express = app as unknown as NestExpressApplication;
  express.useBodyParser('json', { limit: '1mb' });
  express.useBodyParser('raw', { type: 'image/*', limit: '6mb' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.enableShutdownHooks();
  return app;
}
