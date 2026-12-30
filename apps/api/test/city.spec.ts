import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setup } from '../src/setup';

const database = process.env.DATABASE_URL ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';

describe('the city of the owner', () => {
  const before = process.env.DATABASE_URL;
  let app: INestApplication;
  let db: Client;
  let cookie = '';
  const api = () => request(app.getHttpServer());
  const post = (path: string, body: object) => api().post(`/api/v1/admin/city/${path}`).set('Cookie', cookie).send(body);
  const office = (more = {}) => ({ id: randomUUID(), name: 'Tokyo studio', kind: 'YouTube', quarter: 'tokyo', slot: 3, ...more });

  beforeAll(async () => {
    db = new Client(database);
    await db.connect();
    await db.query('DROP SCHEMA IF EXISTS city_test CASCADE; CREATE SCHEMA city_test; SET search_path = city_test');
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=city_test');
    process.env.DATABASE_URL = url.href;
    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setup(module.createNestApplication());
    await app.init();
    const code = warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
    const done = await api().post('/api/v1/admin/setup').set('x-visitor', '203.0.113.9').send({ code, passcode: 'correct horse 42' }).expect(200);
    cookie = done.headers['set-cookie'][0].split(';')[0];
  });
  afterAll(async () => {
    await app.close();
    await db.query('DROP SCHEMA city_test CASCADE');
    await db.end();
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('is only there for the owner', async () => {
    await api().get('/api/v1/admin/city').expect(401);
    await api().post('/api/v1/admin/city/offices').send(office()).expect(401);
  });
  it('opens an office once, on a free lot, and closes it', async () => {
    const mine = office();
    expect((await post('offices', mine)).body.offices).toEqual([mine]);
    expect((await post('offices', mine)).body.offices).toHaveLength(1);
    expect((await post('offices', office())).status).toBe(400);
    const closed = await api().delete(`/api/v1/admin/city/offices/${mine.id}`).set('Cookie', cookie).expect(200);
    expect(closed.body.offices).toEqual([]);
  });
  it('takes only what fits', async () => {
    for (const wrong of [{ name: ' ' }, { name: '<b>x</b>' }, { name: 'x'.repeat(41) }, { kind: 'Casino' }, { quarter: 'atlantis' }, { slot: -1 }, { id: 'x' }]) expect((await post('offices', office(wrong))).status).toBe(400);
  });
  it('shows up to six pictures on the screens', async () => {
    const ad = () => ({ id: randomUUID(), title: 'New video', line: 'Out now', tone: '#4f6cf0' });
    const first = ad();
    await post('ads', first).expect(({ status }) => expect(status).toBeLessThan(300));
    for (let n = 0; n < 5; n++) await post('ads', ad());
    expect((await post('ads', ad())).status).toBe(400);
    expect((await post('ads', { ...ad(), tone: 'red' })).status).toBe(400);
    const left = await api().delete(`/api/v1/admin/city/ads/${first.id}`).set('Cookie', cookie).expect(200);
    expect(left.body.ads).toHaveLength(5);
  });
});
