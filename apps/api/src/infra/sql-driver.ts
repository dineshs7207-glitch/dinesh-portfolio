import type { PGlite } from '@electric-sql/pglite';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { Pool } from 'pg';

export interface SqlSession {
  query<T>(sql: string, values?: unknown[]): Promise<T[]>;
  /** Runs a script of several statements. */
  script(sql: string): Promise<void>;
}

export interface SqlDriver extends SqlSession {
  transaction(work: (session: SqlSession) => Promise<void>): Promise<void>;
  close(): Promise<void>;
}

/** A PostgreSQL server. Used in Docker and production. */
export class ServerDriver implements SqlDriver {
  private readonly pool: Pool;

  constructor(connectionString: string, onIdleError: (error: Error) => void) {
    this.pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 5000 });
    this.pool.on('error', onIdleError);
  }

  private session(target: { query: Pool['query'] }): SqlSession {
    return {
      query: async <T>(sql: string, values: unknown[] = []) => (await target.query(sql, values)).rows as T[],
      script: async (sql) => void (await target.query(sql)),
    };
  }

  query<T>(sql: string, values?: unknown[]) {
    return this.session(this.pool).query<T>(sql, values);
  }

  script(sql: string) {
    return this.session(this.pool).script(sql);
  }

  async transaction(work: (session: SqlSession) => Promise<void>) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await work(this.session({ query: client.query.bind(client) as Pool['query'] }));
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  close() {
    return this.pool.end();
  }
}

/** PostgreSQL inside this process, saved to a folder. Used to run the site on one computer with no database to install. */
export class EmbeddedDriver implements SqlDriver {
  private readonly db: Promise<PGlite>;

  constructor(folder: string) {
    this.db = this.open(folder);
    this.db.catch(() => undefined); // reported by the first query
  }

  private async open(folder: string) {
    await mkdir(dirname(folder), { recursive: true });
    const { PGlite } = await import('@electric-sql/pglite');
    return PGlite.create(folder);
  }

  async query<T>(sql: string, values: unknown[] = []) {
    return (await (await this.db).query<T>(sql, values)).rows;
  }

  async script(sql: string) {
    await (await this.db).exec(sql);
  }

  async transaction(work: (session: SqlSession) => Promise<void>) {
    await (await this.db).transaction((tx) =>
      work({
        query: async <T>(sql: string, values: unknown[] = []) => (await tx.query<T>(sql, values)).rows,
        script: async (sql) => void (await tx.exec(sql)),
      }),
    );
  }

  async close() {
    await (await this.db).close();
  }
}
