import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Client } from 'pg';
import request from 'supertest';
import { AnswerProvider, type ChatMessage } from '../src/ai/answer-provider';
import { AppModule } from '../src/app.module';
import { AppConfig } from '../src/config';
import { setup } from '../src/setup';
import { understand } from '../src/ziva/understand';

describe('what she understands', () => {
  it.each([
    ['Hey Ziva, open the visitors page.', { do: 'open', page: 'visitors' }],
    ['show me my portfolio', { do: 'open', page: 'portfolio' }],
    ['take me to security please', { do: 'open', page: 'security' }],
    ['go back to the overview', { do: 'open', page: 'overview' }],
    ['open my website', { do: 'open', page: 'site' }],
    ['muéstrame las visitas', { do: 'open', page: 'visitors' }],
    ['विज़िटर पेज खोलो', { do: 'open', page: 'visitors' }],
    ['సెక్యూరిటీ చూపించు', { do: 'open', page: 'security' }],
    ['portfolio kholo', { do: 'open', page: 'portfolio' }],
    ['who visited my site today?', { do: 'visits' }],
    ['how many visitors came today', { do: 'visits' }],
    ['is anyone on my site', { do: 'visits' }],
    ['¿Quién vino hoy?', { do: 'visits' }],
    ['ఈరోజు ఎవరు వచ్చారు?', { do: 'visits' }],
    ['aaj kitne log aaye', { do: 'visits' }],
    ['Call me Commander.', { do: 'call', name: 'Commander' }],
    ['ziva call me as commander from now on', { do: 'call', name: 'Commander' }],
    ['call me with my name', { do: 'call', name: null }],
    ['call me by my name', { do: 'call', name: null }],
    ['call me later', undefined],
    ['call me when somebody comes', undefined],
    ['Llámame jefe', { do: 'call', name: 'Jefe' }],
    ['नन्हा', undefined],
    ['speak Telugu', { do: 'speak', language: 'te' }],
    ['Hindi mein baat karo', { do: 'speak', language: 'hi' }],
    ['తెలుగులో మాట్లాడు', { do: 'speak', language: 'te' }],
    ['habla español', { do: 'speak', language: 'es' }],
    ['why is Spanish so fast when people speak it', undefined],
    ['Remember that my interview is on Friday at 3.', { do: 'remember', note: 'my interview is on Friday at 3' }],
    ['remember me?', undefined],
    ['what do you remember?', { do: 'recall' }],
    ['good night Ziva', { do: 'sleep' }],
    ["don't open the visitors page", undefined],
    ['I am worried about my portfolio', undefined],
    ['what can I do here?', { do: 'explain' }],
    ['explain this page', { do: 'explain' }],
    ['tell me a joke', { do: 'joke' }],
    ['ఒక జోక్ చెప్పు', { do: 'joke' }],
    ['Cuéntame un chiste.', { do: 'joke' }],
    ['is my life a joke', undefined],
    ['how many people visited and from where', { do: 'visits' }],
    ['who came from Google', undefined],
  ])('%s', (said, order) => expect(understand(said)).toEqual(order));
});

class Brain extends AnswerProvider {
  enabled = true;
  words = ['[laugh', 'ing] Ha', 'ha! Because light ', 'attracts bugs. 😄', ' Good one?'];
  asked: ChatMessage[] = [];
  down = false;
  async choose() {
    return 'none';
  }
  stream() {
    return this.write('', []);
  }
  async *write(_: string, messages: ChatMessage[]) {
    if (this.down) throw new Error('model down');
    this.asked = messages;
    yield* this.words;
  }
}

describe('ziva', () => {
  let app: INestApplication;
  let cookie: string;
  let voice: Server;
  const heard: string[] = [];
  const brain = new Brain();
  const before = process.env.DATABASE_URL;
  const database = before ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
  const tell = (path: string, body: object = {}) => request(app.getHttpServer()).post(`/api/v1/admin/ziva/${path}`).set('cookie', cookie).send(body);
  const steps = async (path: string, body?: object) => (await tell(path, body).buffer(true).parse((res, done) => {
    let text = '';
    res.on('data', (piece) => (text += piece));
    res.on('end', () => done(null, text));
  }).expect(200)).body.trim().split('\n').map((line: string) => JSON.parse(line)) as Record<string, unknown>[];
  const said = (all: Record<string, unknown>[]) => all.map(({ say }) => say).filter(Boolean).join(' ');

  beforeAll(async () => {
    const client = new Client(database);
    await client.connect();
    await client.query('DROP SCHEMA IF EXISTS ziva_test CASCADE; CREATE SCHEMA ziva_test');
    await client.end();
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=ziva_test');
    process.env.DATABASE_URL = url.href;
    voice = createServer((req, res) => {
      let body = '';
      req.on('data', (piece) => (body += piece));
      req.on('end', () => {
        heard.push(body);
        res.end('RIFFsound');
      });
    });
    await new Promise<void>((resolve) => voice.listen(0, '127.0.0.1', resolve));
    const warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const config = Object.assign(new AppConfig(), { zivaVoiceUrl: `http://127.0.0.1:${(voice.address() as AddressInfo).port}` });
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AnswerProvider).useValue(brain).overrideProvider(AppConfig).useValue(config).compile();
    app = setup(module.createNestApplication());
    await app.init();
    const code = warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
    const done = await request(app.getHttpServer()).post('/api/v1/admin/setup').set('x-visitor', '203.0.113.9').send({ code, passcode: 'correct horse 42' }).expect(200);
    cookie = done.headers['set-cookie'][0].split(';')[0];
  });
  afterAll(async () => {
    await app.close();
    voice.close();
    const client = new Client(database);
    await client.connect();
    await client.query('DROP SCHEMA ziva_test CASCADE');
    await client.end();
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('is only there for the owner', async () => {
    const stranger = request(app.getHttpServer());
    await stranger.get('/api/v1/admin/ziva').expect(401);
    for (const path of ['wake', 'say', 'speak']) await stranger.post(`/api/v1/admin/ziva/${path}`).send({ text: 'hi', language: 'en' }).expect(401);
  });

  it('introduces herself once, and then just says hello', async () => {
    const first = await steps('wake', { zone: 'America/New_York' });
    expect(first[0]).toEqual({ mood: 'surprised' });
    expect(said(first)).toContain("I'm Ziva");
    expect(said(await steps('wake', { zone: 'not a zone' }))).not.toContain("I'm Ziva");
  });

  it('answers in sentences, with a mood and without what cannot be spoken', async () => {
    expect(await steps('say', { text: 'why do you like the dark', page: 'overview' })).toEqual([
      { mood: 'thinking' }, { mood: 'laughing' }, { say: 'Haha!', language: 'en' }, { say: 'Because light attracts bugs.', language: 'en' }, { say: 'Good one?', language: 'en' },
    ]);
    expect(brain.asked.at(-1)!.content).toMatch(/^\[Answer in English\..*the page overview is open.*\] why do you like the dark$/);
    expect(brain.asked[0].role).toBe('user');
  });

  it('opens pages without the model', async () => {
    brain.down = true;
    expect(await steps('say', { text: 'Ziva, open visitors' })).toContainEqual({ open: 'visitors' });
    expect(said(await steps('say', { text: 'who came today?' }))).toBe('Nobody this week yet. Their loss.');
    expect(said(await steps('say', { text: 'how are you' }))).toContain('train of thought');
    brain.down = false;
  });

  it('remembers names, notes and the language', async () => {
    expect(said(await steps('say', { text: 'Call me Commander' }))).toContain('Commander');
    await steps('say', { text: 'Remember that I like filter coffee' });
    expect(said(await steps('say', { text: 'what do you remember' }))).toContain('I like filter coffee');
    await steps('say', { text: 'and now?' });
    expect(brain.asked.at(-1)!.content).toContain('call the owner Commander');
    expect(brain.asked.at(-1)!.content).toContain('I like filter coffee');
    expect(await steps('say', { text: 'speak Spanish' })).toContainEqual({ language: 'es' });
    const { body } = await request(app.getHttpServer()).get('/api/v1/admin/ziva').set('cookie', cookie).expect(200);
    expect(body).toMatchObject({ name: 'Commander', language: 'es', awakeBefore: true, voice: true, notes: [{ note: 'I like filter coffee' }] });
    const left = await request(app.getHttpServer()).delete(`/api/v1/admin/ziva/notes/${body.notes[0].id}`).set('cookie', cookie).expect(200);
    expect(left.body.notes).toEqual([]);
  });

  it('has a voice', async () => {
    const { headers, body } = await tell('speak', { text: 'Hello & welcome', language: 'en' }).expect(200);
    expect(headers['content-type']).toBe('audio/wav');
    expect(body.toString()).toBe('RIFFsound');
    expect(heard.at(-1)).toBe('text=Hello+%26+welcome&language=en');
    await tell('speak', { text: 'x', language: 'fr' }).expect(400);
  });
});
