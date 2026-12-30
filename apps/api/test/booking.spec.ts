import { freeTimes, type Hours } from '../src/booking/slots';
import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { createServer, type Server } from 'node:http';
import { runInNewContext } from 'node:vm';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/infra/database.service';
import { setup } from '../src/setup';

const HOUR = 3_600_000;
const hours: Hours = { days: [1, 2, 3, 4, 5], opens: 540, closes: 1020, minutes: 30, zone: 'America/Chicago' };
const iso = (times: number[]) => times.map((time) => new Date(time).toISOString());

describe('free times', () => {
  // Monday, March 2, 2026, six in the morning in Chicago. The clocks change on Sunday the 8th.
  const now = Date.parse('2026-03-02T12:00:00Z');

  it('keeps the owner\'s hours when the clocks change', () => {
    const times = iso(freeTimes(hours, [], now));
    expect(times[0]).toBe('2026-03-02T16:00:00.000Z'); // four hours from now, not at nine
    expect(times.filter((time) => time.startsWith('2026-03-03'))).toHaveLength(16);
    expect(times.find((time) => time.startsWith('2026-03-06'))).toBe('2026-03-06T15:00:00.000Z');
    expect(times.find((time) => time.startsWith('2026-03-09'))).toBe('2026-03-09T14:00:00.000Z');
    expect(times.some((time) => /2026-03-0[78]/.test(time))).toBe(false);
    expect(times.at(-1)).toBe('2026-03-23T21:30:00.000Z');
  });
  it('leaves out whatever touches something in the calendar, but not what only borders on it', () => {
    const start = Date.parse('2026-03-03T16:00:00Z');
    const times = iso(freeTimes(hours, [[start + 60_000, start + HOUR]], now));
    expect(times).toContain('2026-03-03T15:30:00.000Z');
    expect(times).not.toContain('2026-03-03T16:00:00.000Z');
    expect(times).not.toContain('2026-03-03T16:30:00.000Z');
    expect(times).toContain('2026-03-03T17:00:00.000Z');
  });
  it('works on the other side of the world, where the day is another one', () => {
    const times = iso(freeTimes({ ...hours, zone: 'Asia/Kolkata' }, [], now));
    expect(times[0]).toBe('2026-03-03T03:30:00.000Z');
  });
});

/** Runs the very script the owner is given, against a small stand-in for Google's own services. */
describe('booking', () => {
  const database = process.env.DATABASE_URL ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  const before = { ...process.env };
  const events = new Map<string, any>();
  const mails: string[][] = [];
  let app: INestApplication;
  let db: DatabaseService;
  let google: Server;
  let script: string;
  let cookie: string;
  let code = '';
  let reply: ((body: string) => string) | undefined;
  let calls = 0;

  const http = () => request(app.getHttpServer());
  const owner = (method: 'get' | 'put' | 'delete') => http()[method]('/api/v1/admin/booking').set('cookie', cookie);
  const times = async () => (await http().get('/api/v1/booking').expect(200)).body.times as string[];
  const book = (body: object, visitor = randomUUID()) => http().post('/api/v1/booking').set('x-visitor', visitor).send({ id: randomUUID(), name: 'Ana Gomez', email: `${randomUUID()}@example.com`, ...body });
  const settings = { days: [0, 1, 2, 3, 4, 5, 6], opens: 540, closes: 1020, minutes: 30, zone: 'America/Chicago' };

  const run = (body: string, services: object = {}) => {
    const box = {
      ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (text: string) => ({ text, setMimeType() { return this; } }) },
      LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
      Utilities: { formatDate: (date: Date) => date.toISOString() },
      MailApp: { sendEmail: (...mail: string[]) => mails.push(mail) },
      Calendar: {
        Freebusy: { query: ({ timeMin, timeMax }: { timeMin: string; timeMax: string }) => ({ calendars: { primary: { busy: [...events.values()].map(({ start, end }) => ({ start: start.dateTime, end: end.dateTime })).filter(({ start, end }) => start < timeMax && end > timeMin) } } }) },
        Calendars: { get: () => ({ id: 'owner@example.com', timeZone: 'America/Chicago' }) },
        Events: {
          get: (_: string, id: string) => { if (!events.has(id)) throw new Error('Not Found'); return events.get(id); },
          insert: (event: any, _: string, options: object) => { events.set(event.id, { ...event, options, hangoutLink: 'https://meet.google.com/abc-defg-hij', htmlLink: 'https://calendar.google.com/x' }); return events.get(event.id); },
        },
      },
      console,
      ...services,
    };
    return (runInNewContext(`${code}; doPost`, box) as (e: object) => { text: string })({ postData: { contents: body } }).text;
  };

  beforeAll(async () => {
    const client = new Client(database);
    await client.connect();
    await client.query('DROP SCHEMA IF EXISTS booking_test CASCADE; CREATE SCHEMA booking_test');
    await client.end();
    // As Google does it: the answer is behind a redirect.
    let kept = '';
    google = createServer((req, res) => {
      let body = '';
      req.on('data', (part) => (body += part));
      req.on('end', () => {
        if (req.url === '/answer') return res.end(kept);
        calls++;
        kept = (reply ?? run)(body);
        res.writeHead(302, { location: '/answer' }).end();
      });
    });
    await new Promise<void>((resolve) => google.listen(0, resolve));
    const place = `http://localhost:${(google.address() as { port: number }).port}/`;
    script = `${place}macros/s/abc/exec`;
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=booking_test');
    Object.assign(process.env, { DATABASE_URL: url.href, BOOKING_SCRIPTS: place, REDIS_URL: 'memory' });
    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setup(module.createNestApplication());
    await app.init();
    db = app.get(DatabaseService);
    const setupCode = warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
    const done = await http().post('/api/v1/admin/setup').set('x-visitor', randomUUID()).send({ code: setupCode, passcode: 'correct horse 42' });
    cookie = done.headers['set-cookie'][0].split(';')[0];
  });
  afterEach(() => (reply = undefined));
  afterAll(async () => {
    await db.query('DROP SCHEMA booking_test CASCADE');
    await app.close();
    google.close();
    process.env = before;
    jest.restoreAllMocks();
  });

  it('is closed until the owner connects it, and only the owner sees the script', async () => {
    expect((await http().get('/api/v1/booking').expect(200)).body).toEqual({ connected: false });
    await book({ start: new Date().toISOString() }).expect(503);
    await http().get('/api/v1/admin/booking').expect(401);
    await http().put('/api/v1/admin/booking').send(settings).expect(401);
    const { body } = await owner('get').expect(200);
    expect(body).toMatchObject({ connected: false, minutes: 30, zone: 'America/Chicago' });
    code = body.code;
  });

  it('says which step went wrong', async () => {
    const connect = async (address = script) => (await owner('put').send({ ...settings, script: address }).expect(400)).body.message;
    expect(await connect('https://evil.example/exec')).toContain('not the address of a web app');
    expect(await connect(script.replace('exec', 'dev'))).toContain('not the address of a web app');
    reply = () => '<html>Sign in</html>';
    expect(await connect()).toContain('choose Anyone');
    reply = (body) => run(body, { Calendar: undefined }).replace(/"error":"[^"]*"/, '"error":"Calendar is not defined"');
    expect(await connect()).toContain('add the Google Calendar API');
    reply = (body) => run(body.replace(/"key":"[^"]*"/, '"key":"old"'));
    expect(await connect()).toContain('older copy');
    expect((await owner('get')).body.connected).toBe(false);
    await owner('put').send({ ...settings, opens: 600, closes: 610 }).expect(400);
    await owner('put').send({ ...settings, zone: 'Nowhere/Land' }).expect(400);
  });

  it('puts a booking in the calendar, with an invitation and a video link', async () => {
    expect((await owner('put').send({ ...settings, script }).expect(200)).body.connected).toBe(true);
    const [start] = await times();
    const id = randomUUID();
    const sent = { id, start, email: 'ana@example.com', note: ' About a job ' };
    const { body } = await book(sent).expect(200);
    expect(body).toEqual({ start, minutes: 30, meet: 'https://meet.google.com/abc-defg-hij' });
    expect([...events.values()]).toHaveLength(1);
    expect(events.get(id.replace(/-/g, ''))).toMatchObject({ summary: 'Ana Gomez and Dinesh Sarikonda', description: 'About a job', attendees: [{ email: 'ana@example.com' }], options: { sendUpdates: 'all' } });
    expect(mails[0][0]).toBe('owner@example.com');
    // The connection was lost, and the form tries again.
    await book(sent).expect(200);
    expect(events.size).toBe(1);
    expect(mails).toHaveLength(1);
    // Somebody else had the page open.
    expect((await book({ start }).expect(409)).body.message).toContain('just took that time');
    expect(await times()).not.toContain(start);
  });

  it('asks Google once for many visitors', async () => {
    await owner('put').send(settings).expect(200);
    calls = 0;
    await Promise.all(Array.from({ length: 10 }, times));
    expect(calls).toBe(1);
  });

  it('takes only times it offers, and only what a form would send', async () => {
    const [start] = await times();
    await book({ start: new Date(Date.parse(start) + 60_000).toISOString() }).expect(409);
    await book({ start: new Date(Date.now() + 90 * 24 * HOUR).toISOString() }).expect(409);
    for (const wrong of [{ start, email: 'nobody' }, { start, name: ' ' }, { start, name: 'Win at https://spam.example' }, { start, id: '1' }, { start, note: 'x'.repeat(1001) }, { start: 'soon' }]) await book(wrong).expect(400);
  });

  it('stops somebody who books again and again', async () => {
    const free = await times();
    const visitor = randomUUID();
    const answers = [];
    for (let i = 0; i < 8; i++) answers.push((await book({ start: free[i] }, visitor)).status);
    expect(answers).toEqual([200, 200, 200, 200, 200, 200, 429, 429]);
  });

  it('tells the page when Google is down, so that it can show Google\'s own page', async () => {
    await owner('put').send(settings).expect(200);
    reply = () => 'Error 500';
    await http().get('/api/v1/booking').expect(503);
    reply = undefined;
    expect((await times()).length).toBeGreaterThan(0);
  });

  it('gives the next script another key after disconnecting', async () => {
    const { body } = await owner('delete').expect(200);
    expect(body.connected).toBe(false);
    expect(body.code).not.toBe(code);
    expect((await http().get('/api/v1/booking')).body).toEqual({ connected: false });
  });
});
