import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { originalOf } from '@portfolio/profile';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Client } from 'pg';
import request from 'supertest';
import { AnswerProvider, type ChatMessage } from '../src/ai/answer-provider';
import { AppModule } from '../src/app.module';
import { AppConfig } from '../src/config';
import { isStatus, wishIn } from '../src/office/bots';
import { setup } from '../src/setup';

describe('what the bots understand', () => {
  it.each([
    ['mercury', 'please delete all the questions', 'clear-questions'],
    ['mercury', "don't delete the questions", undefined],
    ['mercury', 'did you delete the questions?', undefined],
    ['earth', 'delete the old visits', 'clear-visits'],
    ['earth', 'undo the last change', undefined],
    ['jupiter', 'Undo my last change', 'undo-change'],
    ['jupiter', 'how do I undo a change', undefined],
    ['uranus', 'sign everybody else out', 'sign-out-others'],
    ['pluto', 'forget my notes', 'clear-notes'],
  ] as const)('%s: %s', (bot, text, action) => expect(wishIn(bot, text)).toBe(action));
  it.each([['how is it going?', true], ['status', true], ['what are you doing', true], ['do you like donuts', false], ['how are babies made', false]])('%s', (text, yes) => expect(isStatus(text)).toBe(yes));
});

class Brain extends AnswerProvider {
  enabled = true;
  words = ['*Beep!* I love ', 'donuts. 🍩 And I also'];
  asked: ChatMessage[] = [];
  instructions = '';
  async choose() {
    return 'none';
  }
  stream() {
    return this.write('', []);
  }
  async *write(instructions: string, messages: ChatMessage[]) {
    this.instructions = instructions;
    this.asked = messages;
    yield* this.words;
  }
}

describe('the office', () => {
  let app: INestApplication;
  let cookie: string;
  let outside: Server;
  let db: Client;
  const asked: string[] = [];
  let code = 95;
  const brain = new Brain();
  const before = process.env.DATABASE_URL;
  const database = before ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  const api = () => request(app.getHttpServer());
  const look = async () => (await api().get('/api/v1/admin/office?zone=America/New_York').set('cookie', cookie).expect(200)).body;
  const ask = async (bot: string, text: string) => (await api().post('/api/v1/admin/office/ask').set('cookie', cookie).send({ bot, text }).expect(200)).body as { say: string; asked: boolean };
  const decide = (id: string, yes: boolean) => api().post(`/api/v1/admin/office/needs/${id}`).set('cookie', cookie).send({ yes });
  const fact = async (bot: string) => (await look()).bots.find(({ name }: { name: string }) => name === bot).fact as string;

  beforeAll(async () => {
    db = new Client(database);
    await db.connect();
    await db.query('DROP SCHEMA IF EXISTS office_test CASCADE; CREATE SCHEMA office_test; SET search_path = office_test');
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=office_test');
    process.env.DATABASE_URL = url.href;
    outside = createServer((req, res) => {
      asked.push(req.url!);
      if (!req.url!.startsWith('/weather')) return void res.end('<h1>the site</h1>');
      res.end(JSON.stringify({ current: { weather_code: code, cloud_cover: 80, temperature_2m: 21.6 }, daily: { sunrise: [1_700_000_000], sunset: [1_700_040_000] } }));
    });
    await new Promise<void>((resolve) => outside.listen(0, '127.0.0.1', resolve));
    const here = `http://127.0.0.1:${(outside.address() as AddressInfo).port}`;
    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const config = Object.assign(new AppConfig(), { siteUrl: new URL(here), weatherUrl: `${here}/weather` });
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AnswerProvider).useValue(brain).overrideProvider(AppConfig).useValue(config).compile();
    app = setup(module.createNestApplication());
    await app.init();
    const setupCode = warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
    const done = await api().post('/api/v1/admin/setup').set('x-visitor', '203.0.113.9').send({ code: setupCode, passcode: 'correct horse 42' }).expect(200);
    cookie = done.headers['set-cookie'][0].split(';')[0];
  });
  afterAll(async () => {
    await app.close();
    outside.close();
    await db.query('DROP SCHEMA office_test CASCADE');
    await db.end();
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('is only there for the owner', async () => {
    await api().get('/api/v1/admin/office').expect(401);
    await api().get('/api/v1/admin/office/weather').expect(401);
    await api().post('/api/v1/admin/office/ask').send({ bot: 'mars', text: 'hi' }).expect(401);
    await api().post('/api/v1/admin/office/needs/1').send({ yes: true }).expect(401);
  });

  it('knows only what is true, and says what is not connected', async () => {
    const { bots, needs, decided } = await look();
    expect(bots).toHaveLength(9);
    expect([needs, decided]).toEqual([[], []]);
    expect(await fact('mars')).toMatch(/answered in \d+ milliseconds/);
    expect(await fact('saturn')).toContain('Nothing is connected');
    expect(await fact('mercury')).toContain('Nobody asked');
    await db.query(`INSERT INTO interviews DEFAULT VALUES`);
    await db.query(`INSERT INTO messages (interview_id, role, content) SELECT id, 'user', 'What did you build?' FROM interviews`);
    expect(await fact('mercury')).toMatch(/one question|1 question.*“What did you build\?”/);
  });

  it('answers from what it knows, and lets the model talk but never act', async () => {
    expect((await ask('uranus', 'how is it going?')).say).toContain('No wrong tries');
    expect(await ask('neptune', 'do you like donuts')).toEqual({ say: 'Beep! I love donuts.', asked: false });
    expect(brain.instructions).toContain('You are Neptune');
    await ask('mercury', 'do you like people');
    expect(brain.instructions).not.toContain('What did you build');
    expect((await look()).needs).toEqual([]);
    await api().post('/api/v1/admin/office/ask').set('cookie', cookie).send({ bot: 'moon', text: 'hi' }).expect(400);
  });

  it('deletes only after a yes, and only once', async () => {
    const total = async (table: string) => Number((await db.query(`SELECT count(*) FROM ${table}`)).rows[0].count);
    expect((await ask('mercury', 'delete the questions')).asked).toBe(true);
    await ask('mercury', 'delete the questions');
    let { needs } = await look();
    expect(needs).toHaveLength(1);
    expect(needs[0].what).toBe('Delete 1 conversation visitors had with your bot');
    await decide(needs[0].id, false).expect(200);
    expect(await total('interviews')).toBe(1);
    await ask('mercury', 'delete the questions');
    ({ needs } = await look());
    const after = (await decide(needs[0].id, true).expect(200)).body;
    expect([await total('interviews'), await total('messages')]).toEqual([0, 0]);
    expect(after.needs).toEqual([]);
    expect(after.decided.map(({ state }: { state: string }) => state)).toEqual(['yes', 'no']);
    await decide(needs[0].id, true).expect(404);
    await decide('nonsense', true).expect(404);
    expect(await ask('mercury', 'delete the questions')).toEqual({ say: 'There is nothing there. I looked twice.', asked: false });
  });

  it('takes back a change, but not one it was not asked about', async () => {
    const read = async () => (await api().get('/api/v1/admin/content').set('cookie', cookie).expect(200)).body;
    const change = async (value: unknown) => api().put('/api/v1/admin/content/jobs').set('cookie', cookie).send({ value, basedOn: (await read()).version }).expect(200);
    const jobs = originalOf('jobs');
    expect(await ask('jupiter', 'undo the last change')).toMatchObject({ asked: false });
    await change(jobs.slice(0, 1));
    await ask('jupiter', 'undo the last change');
    const [stale] = (await look()).needs;
    await change(jobs.slice(0, 2));
    await decide(stale.id, true).expect(409);
    expect((await look()).decided[0].state).toBe('failed');
    await ask('jupiter', 'undo the last change');
    await decide((await look()).needs[0].id, true).expect(200);
    expect((await read()).content.jobs).toHaveLength(1);
  });

  it('wants to lock everybody else out after three wrong tries', async () => {
    const other = (await api().post('/api/v1/admin/sign-in').set('x-visitor', '198.51.100.4').send({ passcode: 'correct horse 42' }).expect(200)).headers['set-cookie'][0].split(';')[0];
    for (let i = 0; i < 3; i++) await api().post('/api/v1/admin/sign-in').set('x-visitor', '198.51.100.7').send({ passcode: 'wrong one 1234' }).expect(401);
    const { needs } = await look();
    expect(needs).toMatchObject([{ bot: 'uranus', what: 'Sign out every other device' }]);
    await decide(needs[0].id, true).expect(200);
    await api().get('/api/v1/admin/office').set('cookie', other).expect(401);
    expect((await look()).needs).toEqual([]); // not asked again the same day
  });

  it('looks at the sky above the owner, roughly', async () => {
    const sky = async (where: string) => (await api().get(`/api/v1/admin/office/weather${where}`).set('cookie', cookie).set('x-visitor', '203.0.113.9').expect(200)).body.weather;
    expect(await sky('?lat=39.12345&lon=-94.56789')).toMatchObject({ sky: 'storm', degrees: 22, clouds: 0.8, exact: true });
    expect(asked.at(-1)).toContain('latitude=39.1&longitude=-94.6');
    code = 73;
    expect((await sky('?lat=39.1&lon=-94.6')).sky).toBe('storm'); // still fresh
    expect((await sky('?lat=10&lon=10')).sky).toBe('snow');
    expect(await sky('')).toBeNull();
    expect(await sky('?lat=999&lon=1')).toBeNull();
  });
});
