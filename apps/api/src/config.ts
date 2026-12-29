import { Injectable } from '@nestjs/common';

const positive = (name: string, fallback: number) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1) throw new Error(`${name} must be a positive whole number`);
  return value;
};

@Injectable()
export class AppConfig {
  readonly databaseUrl = process.env.DATABASE_URL ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  readonly redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';
  readonly questionsPer10Min = positive('QUESTIONS_PER_10_MIN', 20);
  readonly aiDailyLimit = positive('AI_DAILY_LIMIT', 500);
  readonly retentionDays = positive('RETENTION_DAYS', 30);
  readonly azure = {
    endpoint: process.env.AZURE_OPENAI_ENDPOINT || '',
    apiKey: process.env.AZURE_OPENAI_API_KEY || '',
    deployment: process.env.AZURE_OPENAI_DEPLOYMENT || '',
    apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-10-21',
  };
  /** A model on our own server, used when there is no Azure key. It costs nothing, and neither does the voice. */
  readonly ollama = { url: process.env.OLLAMA_URL || '', model: process.env.OLLAMA_MODEL || 'gemma4:e2b', threads: Number(process.env.OLLAMA_THREADS) || undefined };
  /** Where the site is. A passkey only works at this address. */
  readonly siteUrl = new URL(process.env.SITE_URL || 'http://localhost:3000');
  readonly visitDays = positive('VISIT_DAYS', 400);
  readonly voiceUrl = process.env.VOICE_URL || '';
  /** The voice of the owner's assistant (deploy/ziva_voice.py). Without it the browser's own voice speaks. */
  readonly zivaVoiceUrl = process.env.ZIVA_VOICE_URL || '';
  /** Where alerts are handed over. The owner connects a mailbox there on the Security page. */
  readonly mailServer = process.env.MAIL_SERVER || 'smtp.gmail.com:465';
  /** The browsers of Ziva and her bots (apps/computer). Without them she only has the owner's laptop. */
  readonly computerUrl = process.env.COMPUTER_URL || '';
  readonly weatherUrl = process.env.WEATHER_URL || 'https://api.open-meteo.com/v1/forecast';
  /** Where the owner's booking script may be. Its address is typed in, and the server calls nothing else. */
  readonly bookingScripts = process.env.BOOKING_SCRIPTS || 'https://script.google.com/';
  readonly aiEnabled = Boolean(this.azure.endpoint && this.azure.apiKey && this.azure.deployment);
}
