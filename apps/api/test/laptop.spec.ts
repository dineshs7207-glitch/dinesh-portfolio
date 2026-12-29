import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { toComputer } from '../src/computers/orders';
import { setup } from '../src/setup';

describe('the laptop', () => {
  let app: INestApplication;
  let cookie: string;
  let db: Client;
  const before = process.env.DATABASE_URL;
  const database = before ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  const call = (method: 'get' | 'post' | 'put' | 'delete', path: string, from = '203.0.113.9') => request(app.getHttpServer())[method](`/api/v1/admin/${path}`).set('cookie', cookie).set('x-visitor', from);
  let key: string;
  /** What the app on the laptop does: asks what is next, does it, and tells. */
  const next = (results: object[] = [], token = key) => request(app.getHttpServer()).post('/api/v1/laptop/next').set('authorization', `Bearer ${token}`).send({ results });
  /** One question at a time, like the real app. */
  let answers: object[] = [];
  const did: Record<string, unknown>[] = [];
  let running = false;
  const run = async () => {
    running = true;
    let results: object[] = [];
    while (running) {
      const { status, body } = await next(results);
      if (status !== 200) return;
      results = body.orders.map((order: { id: string }) => {
        did.push(order);
        return { id: order.id, result: answers.shift() };
      });
    }
  };
  const obey = (...what: object[]) => {
    answers = what;
    did.length = 0;
  };
  const steps = (text: string) => text.trim().split('\n').map((line) => JSON.parse(line));
  const say = (text: string, page = 'computers') => call('post', 'ziva/say').send({ text, page }).then(({ text: all }) => { const got = steps(all); return { said: got.map((step) => step.say).filter(Boolean).join(' '), steps: got }; });

  beforeAll(async () => {
    db = new Client(database);
    await db.connect();
    await db.query('DROP SCHEMA IF EXISTS laptop_test CASCADE; CREATE SCHEMA laptop_test; SET search_path = laptop_test');
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=laptop_test');
    process.env.DATABASE_URL = url.href;
    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setup(module.createNestApplication());
    await app.init();
    const code = warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
    const done = await request(app.getHttpServer()).post('/api/v1/admin/setup').set('x-visitor', '203.0.113.9').send({ code, passcode: 'correct horse 42' }).expect(200);
    cookie = done.headers['set-cookie'][0].split(';')[0];
  });
  afterAll(async () => {
    await app.close();
    await db.query('DROP SCHEMA laptop_test CASCADE');
    await db.end();
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('is only there for the owner, and only with a key', async () => {
    await request(app.getHttpServer()).get('/api/v1/admin/computers').expect(401);
    await next([], 'x'.repeat(43)).expect(401);
    await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: 'ABCDEFGH', name: 'Mine' }).expect(400);
  });

  it('connects a laptop with a code that works once', async () => {
    const { body } = await call('post', 'computers/code').expect(200);
    await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: 'WRONG', name: 'Mine' }).expect(400);
    const paired = await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: body.code.toLowerCase(), name: 'MY-LAPTOP' }).expect(200);
    key = paired.body.token;
    await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: body.code, name: 'Thief' }).expect(400);
    const { rows } = await db.query('SELECT * FROM laptops');
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(rows)).not.toContain(key);
    expect((await call('get', 'computers')).body).toMatchObject({ open: false, laptops: [{ name: 'MY-LAPTOP', on: false }] });
  });

  it('forgets a code after ten wrong tries', async () => {
    const { body } = await call('post', 'computers/code');
    for (let i = 0; i < 10; i++) await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: 'NOPE', name: 'x' }).expect(400);
    await request(app.getHttpServer()).post('/api/v1/laptop/pair').send({ code: body.code, name: 'x' }).expect(400);
  });

  it('does nothing while it is off or locked', async () => {
    expect((await say('open youtube')).said).toContain('not connected');
    const waiting = next().then((response) => response);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect((await say('open youtube')).said).toContain('really you');
    await call('post', 'computers/do').send({ act: 'look' }).expect(403);
    await call('get', 'computers/screen').expect(403);
    await call('post', 'computers/open', '203.0.113.50').send({ passcode: 'wrong wrong 1' }).expect(401);
    expect((await call('post', 'computers/open').send({ passcode: 'correct horse 42' }).expect(200)).body).toMatchObject({ open: true, laptops: [{ on: true }] });
    void run();
    expect((await waiting).body).toEqual({ orders: [], watch: false });
  });

  it('carries out what is said', async () => {
    obey({ ok: true, name: 'youtube.com' });
    expect((await say('Ziva, open YouTube')).said).toBe('Opening youtube.com.');
    expect(did).toEqual([{ id: expect.any(String), act: 'address', text: 'https://youtube.com' }]);
  });

  it('asks first, and does it only after a yes', async () => {
    obey({ ok: false, asks: 'press', name: 'Pay now' }, { ok: true, name: 'Pay now' }, { ok: false, asks: 'press', name: 'Pay now' });
    expect((await say('click pay now')).said).toContain('Should I press it?');
    await say('yes');
    // The yes was for that one thing.
    expect((await say('press pay now')).said).toContain('Should I press it?');
    expect((await say('no')).said).toContain('left it alone');
    await say('how are you');
    expect(did.map(({ sure }) => sure)).toEqual([undefined, true, undefined]);
  });

  it('never writes down what was typed', async () => {
    obey({ ok: true });
    await say('type My Secret Words');
    expect(did).toMatchObject([{ act: 'type', text: 'My Secret Words' }]);
    expect(JSON.stringify((await db.query('SELECT content FROM ziva_messages')).rows)).not.toContain('Secret');
  });

  it('shows numbers', async () => {
    obey({ ok: true, marks: [{ n: 1, name: 'Search', x: 0.1, y: 0.1, w: 0.2, h: 0.05 }] });
    const { steps: all, said } = await say('show numbers');
    expect(all.find((step) => step.marks)).toMatchObject({ marks: [{ n: 1, name: 'Search' }] });
    expect(said).toContain('1 things');
  });

  it('shows the screen only while somebody looks', async () => {
    const picture = Buffer.from([0xff, 0xd8, 1, 2, 3]);
    const send = () => request(app.getHttpServer()).post('/api/v1/laptop/screen').set('authorization', `Bearer ${key}`).set('content-type', 'image/jpeg').send(picture);
    expect((await send().expect(200)).body).toEqual({ watch: false });
    const looking = call('get', 'computers/screen?after=0').then((response) => response);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect((await send().expect(200)).body).toEqual({ watch: true });
    const seen = await looking;
    expect(seen.status).toBe(200);
    expect(seen.body).toEqual(picture);
    await request(app.getHttpServer()).post('/api/v1/laptop/screen').set('authorization', `Bearer ${key}`).set('content-type', 'image/jpeg').send(Buffer.from('<html>')).expect(400);
  });

  it('is gone when the laptop says goodbye or is removed', async () => {
    running = false;
    await request(app.getHttpServer()).post('/api/v1/laptop/bye').set('authorization', `Bearer ${key}`).expect(200);
    expect((await call('get', 'computers')).body.laptops[0].on).toBe(false);
    const { body } = await call('get', 'computers');
    await call('delete', `computers/laptops/${body.laptops[0].id}`).expect(200);
    await next().expect(401);
  });
});

describe('orders for a computer', () => {
  it.each([
    ['open youtube', { act: 'address', text: 'https://youtube.com' }], ['Open Excel', { act: 'open', text: 'excel' }], ['open my downloads folder', { act: 'open', text: 'downloads folder' }],
    ['search for flights to Hyderabad', { act: 'address', text: 'https://www.google.com/search?q=flights%20to%20hyderabad' }], ['open youtube and search for telugu songs', { act: 'address', text: 'https://www.youtube.com/results?search_query=telugu%20songs' }],
    ['search youtube for cats', { act: 'address', text: 'https://www.youtube.com/results?search_query=cats' }], ['play naatu naatu on youtube', { act: 'address', text: 'https://www.youtube.com/results?search_query=naatu%20naatu' }],
    ['scroll down', { act: 'scroll', amount: 6 }], ['go back', { act: 'key', key: 'alt+left' }], ['press 5', { act: 'click', n: 5 }], ['click number three', { act: 'click', n: 3 }], ['press enter', { act: 'key', key: 'enter' }],
    ['click sign in', { act: 'click', text: 'sign in' }], ['type Hello, World', { act: 'type', text: 'Hello, World' }], ['switch to chrome', { act: 'switch', text: 'chrome' }], ['close this window', { act: 'close' }],
    ['what does this say?', { act: 'read' }], ['yes', { act: 'yes' }], ['no', { act: 'no' }], ['go to example dot com', { act: 'address', text: 'https://example.com' }],
    ['యూట్యూబ్ తెరువు', { act: 'address', text: 'https://youtube.com' }], ['यूट्यूब खोलो', { act: 'address', text: 'https://youtube.com' }], ['abre youtube', { act: 'address', text: 'https://youtube.com' }],
    ['కిందికి', { act: 'scroll', amount: 6 }], ['नीचे करो', { act: 'scroll', amount: 6 }], ['अवश्य', undefined], ['muestra los números', { act: 'look' }],
  ])('%s', (said, act) => expect(toComputer(said, true)).toEqual(act));

  it.each(['how are you today', 'tell me a joke', 'I had a bad day', 'type of music do you like', 'I want to open up to you about something that is on my mind today', 'what is a server', 'scroll down', 'press 5'])('is only talk on another page: %s', (said) => expect(toComputer(said, false)).toBeUndefined());
});
