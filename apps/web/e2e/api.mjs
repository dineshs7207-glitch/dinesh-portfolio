import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import pg from 'pg';

/** The API with an empty set of tables of its own, so that the tests neither need nor touch what a developer has. Its log, with the setup code in it, goes to a file. */
const database = process.env.DATABASE_URL ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
const client = new pg.Client(database);
await client.connect();
await client.query('DROP SCHEMA IF EXISTS e2e CASCADE; CREATE SCHEMA e2e');
await client.end();
const url = new URL(database);
url.searchParams.set('options', '-c search_path=e2e');

mkdirSync('e2e/.log', { recursive: true });
const log = createWriteStream('e2e/.log/api.log');
const api = spawn(process.execPath, ['../api/dist/main.js'], { env: { ...process.env, DATABASE_URL: url.href, NO_COLOR: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
api.stdout.pipe(log);
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => api.kill(signal));
api.on('exit', (code) => process.exit(code ?? 0));
