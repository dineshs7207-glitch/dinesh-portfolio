import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomBytes, randomUUID } from 'node:crypto';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setup } from '../src/setup';

const mails: { to: string; subject: string; text: string }[] = [];
let refuse: string | undefined;
jest.mock('nodemailer', () => ({
  createTransport: () => ({
    sendMail: async (mail: (typeof mails)[number]) => {
      if (refuse) throw Object.assign(new Error('no'), { code: refuse });
      mails.push(mail);
    },
  }),
}));

const base64 = (length: number) => randomBytes(length).toString('base64');
const PROOF = base64(32);
const lock = (proof = PROOF) => ({ salt: base64(16), rounds: 600_000, proof, wrapped: base64(60) });

describe('the vault', () => {
  let app: INestApplication;
  let cookie: string;
  let db: Client;
  const before = process.env.DATABASE_URL;
  const database = before ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  const call = (method: 'get' | 'post' | 'put' | 'delete', path: string, from = '203.0.113.9') => request(app.getHttpServer())[method](`/api/v1/admin/${path}`).set('cookie', cookie).set('x-visitor', from);
  const open = (proof = PROOF, from?: string) => call('post', 'vault/open', from).send({ proof });
  const item = { id: randomUUID(), sealed: base64(80) };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

  beforeAll(async () => {
    db = new Client(database);
    await db.connect();
    await db.query('DROP SCHEMA IF EXISTS vault_test CASCADE; CREATE SCHEMA vault_test; SET search_path = vault_test');
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=vault_test');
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
    await db.query('DROP SCHEMA vault_test CASCADE');
    await db.end();
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('is only there for the owner', async () => {
    for (const [method, path] of [['get', 'vault'], ['post', 'vault'], ['post', 'vault/open'], ['post', 'vault/close'], ['post', 'vault/face/options'], ['post', 'vault/face'], ['post', 'vault/faces/options'], ['post', 'vault/faces'], ['put', 'vault/passcode'], ['put', 'vault/items'], ['delete', `vault/items/${item.id}`], ['post', 'vault/start-over'], ['put', 'mailer'], ['delete', 'mailer']] as const) {
      await request(app.getHttpServer())[method](`/api/v1/admin/${path}`).expect(401);
    }
  });

  it('is made once, and not with a weak lock', async () => {
    await call('post', 'vault').send({ ...lock(), rounds: 1000 }).expect(400);
    const { body } = await call('post', 'vault').send(lock()).expect(200);
    expect(body).toMatchObject({ ready: true, faces: 0 });
    expect(JSON.stringify(body)).not.toMatch(/proof|wrapped/);
    await call('post', 'vault').send(lock()).expect(409);
  });

  it('gives and takes passwords only while it is open', async () => {
    await call('put', 'vault/items').send({ items: [item] }).expect(200);
    await call('post', 'vault/close').expect(200);
    await call('put', 'vault/items').send({ items: [item] }).expect(403);
    await call('put', 'vault/passcode').send(lock()).expect(403);
    await call('delete', `vault/items/${item.id}`).expect(403);
    await call('post', 'vault/faces').send({ response: { id: 'x' }, wrapped: base64(60) }).expect(403);
    const { body } = await open().expect(200);
    expect(body.items).toMatchObject([item]);
    await call('put', 'vault/items').send({ items: [{ id: 'x', sealed: 'not sealed!' }] }).expect(400);
  });

  it('changes its passcode', async () => {
    const next = base64(32);
    await call('put', 'vault/passcode').send(lock(next)).expect(200);
    await open().expect(401);
    await open(next).expect(200);
    await call('put', 'vault/passcode').send(lock()).expect(200);
  });

  it('refuses a Face ID nobody added', async () => {
    await call('post', 'vault/face').send({ response: { id: 'nope' } }).expect(401);
    await open().expect(200);
  });

  it('keeps a mailbox only when a test email goes out, and never shows its password', async () => {
    const box = { address: 'alerts@example.com', secret: 'abcd efgh ijkl mnop', to: 'me@example.com', zone: 'America/New_York' };
    refuse = 'EAUTH';
    expect((await call('put', 'mailer').send(box).expect(400)).body.message).toContain('app password');
    expect((await call('get', 'security')).body.mailer).toBeNull();
    refuse = undefined;
    const { text } = await call('put', 'mailer').send(box).expect(200);
    expect(JSON.parse(text).mailer).toEqual({ address: box.address, to: box.to });
    expect(text).not.toMatch(/abcd/);
    expect(mails.pop()?.subject).toBe('Your alerts work');
  });

  it('emails after the fourth wrong passcode, not before and not twice, then stops the tries', async () => {
    for (let i = 0; i < 3; i++) await open(base64(32)).expect(401);
    await settle();
    expect(mails).toEqual([]);
    await open(base64(32)).expect(401);
    await settle();
    expect(mails).toMatchObject([{ to: 'me@example.com', subject: 'Wrong passcode for your vault' }]);
    expect(mails[0]!.text).toContain('4 times');
    await open(base64(32)).expect(401);
    // Even the right one has to wait now, from this address. Signing in is not touched by it.
    await open().expect(429);
    await settle();
    expect(mails).toHaveLength(1);
    await call('post', 'sign-in').send({ passcode: 'correct horse 42' }).expect(200);
    await open(PROOF, '198.51.100.7').expect(200);
  });

  it('emails about wrong passcodes for the admin too', async () => {
    mails.length = 0;
    for (let i = 0; i < 4; i++) await call('post', 'sign-in', '198.51.100.9').send({ passcode: 'nope' }).expect(401);
    await settle();
    expect(mails).toMatchObject([{ subject: 'Wrong passcode for your admin' }]);
  });

  it('starts over only with the passcode of the admin, and then it is empty', async () => {
    await call('post', 'vault/start-over', '198.51.100.8').send({ passcode: 'nope' }).expect(401);
    expect((await call('get', 'vault')).body.ready).toBe(true);
    expect((await call('post', 'vault/start-over', '198.51.100.8').send({ passcode: 'correct horse 42' }).expect(200)).body.ready).toBe(false);
    expect((await db.query('SELECT 1 FROM vault_items')).rowCount).toBe(0);
  });
});
