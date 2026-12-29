import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { answerText, applyContent, billboard, placeFor, originalOf, preparedAnswer, projects, subjectOf, systemPrompt, talkPrompt, viewable, walks, websites } from '@portfolio/profile';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { DatabaseService } from '../src/infra/database.service';
import { setup } from '../src/setup';

const database = process.env.DATABASE_URL ?? 'postgres://portfolio:portfolio@localhost:5432/portfolio';
const CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const PASSCODE = 'correct horse 42';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

/** Runs against real PostgreSQL, in a schema of its own, so that no owner or edit of a developer is touched. */
describe('admin', () => {
  let app: INestApplication;
  let db: DatabaseService;
  let warned: jest.SpyInstance;
  let code: string;
  let cookie: string;
  let address: string;
  const before = process.env.DATABASE_URL;

  const http = () => request(app.getHttpServer());
  const send = (method: 'get' | 'post' | 'put' | 'delete', path: string) => http()[method](`/api/v1/${path}`).set('x-visitor', address).set('user-agent', CHROME);
  const owner = (method: 'get' | 'post' | 'put' | 'delete', path: string) => send(method, path).set('cookie', cookie);
  const start = async () => {
    warned = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setup(module.createNestApplication());
    await app.init();
    db = app.get(DatabaseService);
    return warned.mock.calls.map(([line]) => /setup code: (\S+)/.exec(String(line))?.[1]).find(Boolean);
  };
  const save = async (section: string, value: unknown) => {
    const { body } = await owner('get', 'admin/content');
    return owner('put', `admin/content/${section}`).send({ value, basedOn: body.version });
  };
  const added = () => ({
    id: 'trail-finder', company: 'Trail Finder', title: 'Hiking routes by mood', summary: 'It picks a hike that fits your day.', own: true, about: ['A hiking app for lazy Sundays.'], did: ['Built the map.'],
    stats: [['12', 'trails']], flow: [['Mood', 'React']], stack: ['React', 'MapLibre'], shots: [], try: { kind: 'link', image: '/media/00000000-0000-4000-8000-000000000000', url: 'https://example.com/' },
  });

  beforeAll(async () => {
    const client = new Client(database);
    await client.connect();
    await client.query('DROP SCHEMA IF EXISTS admin_test CASCADE; CREATE SCHEMA admin_test');
    await client.end();
    const url = new URL(database);
    url.searchParams.set('options', '-c search_path=admin_test');
    process.env.DATABASE_URL = url.href;
    code = (await start())!;
  });
  beforeEach(() => (address = `203.0.113.${Math.floor(Math.random() * 250)}-${Math.random()}`));
  afterAll(async () => {
    await db.query('DROP SCHEMA admin_test CASCADE');
    await app.close();
    applyContent({});
    if (before === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = before;
    jest.restoreAllMocks();
  });

  it('only gives the first passcode to somebody who can read the server log', async () => {
    expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect((await send('get', 'admin/state')).body).toEqual({ ready: false, signedIn: false, passkeys: 0 });
    await send('post', 'admin/setup').send({ code: 'AAAA-AAAA-AAAA', passcode: PASSCODE }).expect(401);
    await send('post', 'admin/setup').send({ code, passcode: 'short' }).expect(400);
    await send('post', 'admin/sign-in').send({ passcode: '' }).expect(400);
    const done = await send('post', 'admin/setup').send({ code: code.toLowerCase(), passcode: PASSCODE }).expect(200);
    expect(done.headers['set-cookie'][0]).toMatch(/^admin=[\w-]{43};.*HttpOnly.*SameSite=Strict/);
    cookie = done.headers['set-cookie'][0].split(';')[0];
    await send('post', 'admin/setup').send({ code, passcode: 'another passcode' }).expect(401);
    expect((await owner('get', 'admin/state')).body).toEqual({ ready: true, signedIn: true, passkeys: 0 });
    const [stored] = await db.query<{ passcode_hash: string }>('SELECT passcode_hash FROM owner');
    expect(stored.passcode_hash).not.toContain(PASSCODE);
    const [session] = await db.query<{ token_hash: string }>('SELECT token_hash FROM sessions');
    expect(cookie).not.toContain(session.token_hash);
  });

  it('lets nobody else in', async () => {
    for (const [method, path] of [['get', 'admin/content'], ['put', 'admin/content/projects'], ['delete', 'admin/content/projects'], ['post', 'admin/content/restore'], ['post', 'admin/media'], ['get', 'admin/visits'], ['get', 'admin/visits/x'], ['get', 'admin/security'], ['post', 'admin/passcode'], ['post', 'admin/sign-out-others'], ['post', 'admin/passkeys/options'], ['post', 'admin/passkeys'], ['delete', 'admin/passkeys/x']] as const) {
      await send(method, path).expect(401);
      await send(method, path).set('cookie', 'admin=made-up').expect(401);
    }
  });

  it('stops guessing after five wrong tries, also when they come together', async () => {
    const tries = await Promise.all(Array.from({ length: 12 }, () => send('post', 'admin/sign-in').send({ passcode: 'wrong' })));
    expect(tries.filter(({ status }) => status === 401).length).toBeLessThanOrEqual(5);
    expect(tries.some(({ status }) => status === 429)).toBe(true);
    await send('post', 'admin/sign-in').send({ passcode: PASSCODE }).expect(429);
    address = 'somewhere-else';
    await send('post', 'admin/sign-in').send({ passcode: PASSCODE }).expect(200);
    const { body } = await owner('get', 'admin/security').expect(200);
    expect(body.signIns.filter(({ ok }: { ok: boolean }) => !ok).length).toBeGreaterThan(4);
    expect(body.sessions).toHaveLength(2);
    expect(JSON.stringify(body)).not.toMatch(/token|hash/);
  });

  it('refuses a passkey nobody added', async () => {
    expect((await send('post', 'admin/passkey/options').expect(200)).body.challenge).toBeTruthy();
    await send('post', 'admin/passkey').send({ response: { id: 'nope' } }).expect(401);
  });

  it('puts an edit on the site, in the bot and in what it says, at once', async () => {
    const list = originalOf('projects');
    list[0].title = 'Case work without the paperwork';
    expect((await save('projects', [...list, added()])).status).toBe(200);
    const { body } = await http().get('/api/v1/content').expect(200);
    expect(body.content.projects[0].title).toBe('Case work without the paperwork');
    expect(body.content.jobs).toBeUndefined();
    expect(projects.at(-1)).toMatchObject({ id: 'trail-finder', question: 'Tell me about Trail Finder.' });
    expect(systemPrompt).toContain('Trail Finder');
    expect(systemPrompt).toContain('with all 8');
    expect(talkPrompt).toContain('Trail Finder');
    expect(viewable).toContain('trail-finder');
    expect(walks['walk-work']).toContain('about-trail-finder');
    expect(preparedAnswer('Tell me about Trail Finder.')).toContain('picks a hike');
    expect(answerText('about-trail-finder')).toContain('hiking app for lazy Sundays');
    expect(placeFor('about-trail-finder')).toMatchObject({ project: 'trail-finder', });
    // What was there keeps its own answers and its working model.
    expect(subjectOf('Tell me about the Vialto project')).toBe('vialto');
    expect(projects[0].try).toEqual(originalOf('projects')[0].try);
  });

  it('takes a hidden project off the site and out of what the bot shows', async () => {
    const list = [...originalOf('projects'), added()].map((project) => (project.id === 'vialto' || project.id === 'balam' ? { ...project, hidden: true } : project));
    expect((await save('projects', list)).status).toBe(200);
    expect(projects.map(({ id }) => id)).not.toContain('balam');
    expect(walks['walk-work']).not.toContain('balam');
    expect(placeFor('balam')).toMatchObject({ section: 'work' });
    expect(placeFor('balam')?.project).toBeUndefined();
    expect(billboard.map(({ id }) => id)).not.toContain('results');
    expect(systemPrompt).not.toContain('Balam');
    expect((await owner('get', 'admin/content')).body.content.projects).toHaveLength(8);
    expect(JSON.stringify((await http().get('/api/v1/content')).body)).not.toContain('Balam');
  });

  it('puts a new sample website on the site, apart from the projects', async () => {
    const list = originalOf('websites');
    const site = { ...added(), id: 'law-firm', company: 'Hale and Reed, a sample website for a law firm' };
    expect((await save('websites', [...list, { ...site, try: { image: site.try.image, url: 'https://samples.dineshrevanths.tech/law-firm/' } }])).status).toBe(200);
    expect(websites.at(-1)).toMatchObject({ id: 'law-firm', own: true, question: 'I want a website like Hale and Reed.', try: { kind: 'site' } });
    expect(projects.map(({ id }) => id)).not.toContain('law-firm');
    expect(talkPrompt).toContain('Hale and Reed');
    expect((await save('websites', [...list, { ...site, try: { image: site.try.image } }])).body.message).toMatch(/Website address/);
    // The last one can be hidden too: the section goes with it.
    expect((await save('websites', list.map((one) => ({ ...one, hidden: true })))).status).toBe(200);
    expect(websites).toHaveLength(0);
    expect(systemPrompt).not.toContain('SAMPLE WEBSITES');
  });

  it('does not save what would break the site', async () => {
    const wrong = async (section: string, value: unknown, why: RegExp) => {
      const answer = await save(section, value);
      expect([answer.status, answer.body.message]).toEqual([400, expect.stringMatching(why)]);
    };
    const list = originalOf('projects');
    await wrong('projects', [], /at least one/);
    await wrong('projects', 'text', /up to 60/);
    await wrong('projects', [...list, list[0]], /twice/);
    await wrong('projects', [...list, { ...added(), id: 'azure' }], /used twice/);
    await wrong('projects', [...list, { ...added(), id: '../x' }], /no proper name/);
    await wrong('projects', [{ ...list[0], title: '' }], /Title: this can't be empty/);
    await wrong('projects', [{ ...list[0], title: 'x'.repeat(200) }], /letters too long/);
    await wrong('projects', [...list, { ...added(), try: { image: 'https://elsewhere.com/a.png' } }], /choose a picture/);
    await wrong('projects', [...list, { ...added(), try: { ...added().try, url: 'javascript:alert(1)' } }], /https/);
    await wrong('certifications', [{ ...originalOf('certifications')[0], link: 'http://example.com' }], /https/);
    await wrong('skills', [{ ...originalOf('skills')[0], tools: [['Java', 400]] }], /0 to 100/);
    await wrong('intro', { ...originalOf('intro'), email: 'not an email' }, /not an email/);
    await wrong('intro', { ...originalOf('intro'), booking: 'http://example.com' }, /https/);
    await wrong('nothing', [], /no such section/i);
    await owner('put', 'admin/content/projects').send({ value: list }).expect(400);
    // The form can't change what it doesn't show.
    const sneaky = originalOf('projects').map((project) => ({ ...project, try: { kind: 'app', url: 'https://evil.example' }, extra: 1 }));
    expect((await save('projects', sneaky)).status).toBe(200);
    expect(projects[0]).toEqual(originalOf('projects')[0]);
  });

  it('gives back exactly what was there when nothing was changed', async () => {
    for (const section of ['intro', 'projects', 'websites', 'jobs', 'education', 'certifications', 'skills'] as const) {
      expect((await save(section, originalOf(section))).body.content[section]).toEqual(originalOf(section));
    }
  });

  it('can undo, and does not let two windows overwrite each other', async () => {
    const jobs = originalOf('jobs');
    const first = await save('jobs', jobs.map((job, i) => (i ? job : { ...job, role: 'Lead developer' })));
    const version = first.body.version;
    await owner('put', 'admin/content/jobs').send({ value: jobs, basedOn: version - 1 }).expect(400);
    const reset = await owner('delete', `admin/content/jobs?basedOn=${version}`).expect(200);
    expect(reset.body.content.jobs).toBeUndefined();
    expect(reset.body.versions[0].note).toBe('Experience: back to the original');
    const back = await owner('post', 'admin/content/restore').send({ version, basedOn: reset.body.version }).expect(200);
    expect(back.body.content.jobs[0].role).toBe('Lead developer');
    await owner('post', 'admin/content/restore').send({ version: 999_999, basedOn: back.body.version }).expect(400);
  });

  it('keeps pictures, and nothing that only pretends to be one', async () => {
    const { body } = await owner('post', 'admin/media').set('content-type', 'image/png').send(PNG).expect(200);
    expect(body.src).toMatch(/^\/media\/[0-9a-f-]{36}$/);
    const picture = await http().get(`/api/v1${body.src}`).expect(200);
    expect(picture.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(picture.body, PNG)).toBe(0);
    await owner('post', 'admin/media').set('content-type', 'image/png').send(Buffer.from('<svg onload="alert(1)">')).expect(400);
    await owner('post', 'admin/media').set('content-type', 'text/html').send('<b>').expect(400);
    await http().get('/api/v1/media/00000000-0000-4000-8000-000000000000').expect(404);
    await http().get('/api/v1/media/x').expect(400);
  });

  it('counts a visitor, what they opened and how long they stayed, without keeping their address', async () => {
    address = '8.8.8.8';
    const { id } = (await send('post', 'visits').send({ from: 'https://www.linkedin.com/feed/', to: 'Acme <b>' }).expect(200)).body;
    await db.query("UPDATE visits SET seen_at = now() - interval '14 seconds' WHERE id = $1", [id]);
    await send('post', 'visits/beat').send({ id }).expect(204);
    for (const event of [{ kind: 'project', name: 'vialto' }, { kind: 'project', name: 'vialto' }, { kind: 'resume', name: 'open' }]) await send('post', 'visits/beat').send({ id, ...event }).expect(204);
    expect((await send('post', 'visits').send({})).body.id).toBe(id); // a reload
    await db.query("UPDATE visits SET seen_at = now() - interval '10 minutes' WHERE id = $1", [id]);
    await send('post', 'visits/beat').send({ id }).expect(204); // a sleeping laptop

    const { body } = await owner('get', 'admin/visits?days=7&zone=America/Chicago').expect(200);
    expect(body).toMatchObject({ days: 7, visits: 1, people: 1, today: 1, here: 1, seconds: 14, projects: [{ name: 'vialto', visits: 1 }], sources: [{ name: 'LinkedIn', visits: 1 }], reached: [{ name: 'resume', visits: 1 }] });
    expect(body.perDay).toHaveLength(7);
    expect(body.perDay[6].visits).toBe(1);
    expect(body.latest[0]).toMatchObject({ label: 'Acme b', device: 'Mac', browser: 'Chrome', place: expect.stringContaining('United States'), projects: ['vialto'], here: true });
    expect(body.places[0].lat).toEqual(expect.any(Number));
    expect((await owner('get', `admin/visits/${id}`)).body.map(({ name }: { name: string }) => name)).toEqual(['vialto', 'open']);
    expect(JSON.stringify(await db.query('SELECT * FROM visits'))).not.toContain('8.8.8.8');
    await owner('get', 'admin/visits/nope').expect(404);
  });

  it('does not count robots or nonsense', async () => {
    expect((await send('post', 'visits').set('user-agent', 'Mozilla/5.0 (compatible; Googlebot/2.1)').send({})).body).toEqual({});
    await send('post', 'visits/beat').send({ id: 'x' }).expect(400);
    await send('post', 'visits/beat').send({ id: '00000000-0000-4000-8000-000000000000', kind: 'page', name: 'home' }).expect(204);
    await send('post', 'visits/beat').send({ id: '00000000-0000-4000-8000-000000000000', kind: 'other', name: 'home' }).expect(400);
    expect((await owner('get', 'admin/visits')).body.visits).toBe(1);
  });

  it('changes the passcode and signs the other devices out', async () => {
    await owner('post', 'admin/passcode').send({ old: 'wrong', passcode: 'a new passcode' }).expect(401);
    const { body } = await owner('post', 'admin/passcode').send({ old: PASSCODE, passcode: 'a new passcode' }).expect(200);
    expect(body.sessions).toEqual([expect.objectContaining({ here: true, device: 'Chrome on Mac' })]);
    await send('post', 'admin/sign-in').send({ passcode: PASSCODE }).expect(401);
    await send('post', 'admin/sign-in').send({ passcode: 'a new passcode' }).expect(200);
  });

  it('has the edits back after a restart, and no new setup code', async () => {
    await app.close();
    applyContent({});
    warned.mockRestore();
    expect(await start()).toBeUndefined();
    expect((await http().get('/api/v1/content')).body.content.jobs[0].role).toBe('Lead developer');
    expect(systemPrompt).toContain('Lead developer');
    await owner('get', 'admin/content').expect(200);
  });

  it('is closed again after signing out', async () => {
    await owner('post', 'admin/sign-out').expect(200);
    await owner('get', 'admin/content').expect(401);
  });
});
