import { Injectable, Logger, OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AppConfig } from '../config';
import { EmbeddedDriver, ServerDriver, SqlDriver } from './sql-driver';

const MIGRATIONS = join(__dirname, '../../migrations');
const EMBEDDED = 'embedded:';

@Injectable()
export class DatabaseService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly driver: SqlDriver;
  private migrated!: () => void;
  /** Resolves once the tables are there. Nest starts several services at the same time. */
  readonly ready = new Promise<void>((resolve) => (this.migrated = resolve));

  constructor({ databaseUrl }: AppConfig) {
    this.driver = databaseUrl.startsWith(EMBEDDED)
      ? new EmbeddedDriver(databaseUrl.slice(EMBEDDED.length))
      : new ServerDriver(databaseUrl, (error) => this.logger.error(`Idle connection failed: ${error.message}`));
  }

  query<T>(sql: string, values?: unknown[]): Promise<T[]> {
    return this.driver.query<T>(sql, values);
  }

  /** Applies new files in /migrations in order. The lock lets several instances start together. */
  async onModuleInit() {
    await this.driver.transaction(async (session) => {
      await session.query('SELECT pg_advisory_xact_lock(727274)');
      await session.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
      const applied = new Set((await session.query<{ name: string }>('SELECT name FROM migrations')).map((r) => r.name));
      const files = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql') && !applied.has(f)).sort();
      for (const file of files) {
        await session.script(await readFile(join(MIGRATIONS, file), 'utf8'));
        await session.query('INSERT INTO migrations (name) VALUES ($1)', [file]);
        this.logger.log(`Applied ${file}`);
      }
    });
    this.migrated();
  }

  async onApplicationShutdown() {
    await this.driver.close();
  }
}
