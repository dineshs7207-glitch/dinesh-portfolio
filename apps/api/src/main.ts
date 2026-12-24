import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { setup } from './setup';

async function main() {
  const app = setup(await NestFactory.create(AppModule));
  if (process.env.NODE_ENV !== 'production') {
    const spec = new DocumentBuilder().setTitle('Portfolio API').setVersion('1').build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, spec));
  }
  await app.listen(Number(process.env.PORT ?? 4000), process.env.HOST ?? '0.0.0.0');
}

void main();
