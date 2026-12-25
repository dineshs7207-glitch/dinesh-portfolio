import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { answerIdOf, answerText, commandOf, interruption, patience, preparedAnswer, quipFor, sayAgain, showIdOf, shows, thinking, thinkingFor, sentencesIn } from '@portfolio/profile';
import request from 'supertest';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { AnswerProvider, ChatMessage } from '../src/ai/answer-provider';
import { SpeechService } from '../src/ai/speech.service';
import { AppModule } from '../src/app.module';
import { AppConfig } from '../src/config';
import { DatabaseService } from '../src/infra/database.service';
import { InterviewsRepository } from '../src/interviews/interviews.repository';
import { setup } from '../src/setup';

/** Runs against real PostgreSQL and Redis; only the AI model is replaced. */
class FakeAi extends AnswerProvider {
  enabled = true;
  talksFreely = false;
  words = ['I ', 'build ', 'things.'];
  calls: ChatMessage[][] = [];
  failAfter = Infinity;
  choice = 'none';
  async choose() {
    if (this.failAfter === 0) throw new Error('model down');
    return this.choice;
  }
  async *stream(messages: ChatMessage[]) {
    this.calls.push(messages);
    for (const [i, word] of this.words.entries()) {
      if (i >= this.failAfter) throw new Error('model down');
      yield word;
    }
  }
}

describe('interviews', () => {
  let app: INestApplication;
  let ai: FakeAi;
  let config: AppConfig;
  let db: DatabaseService;
  let visitor: string;
  const unique = () => `question ${Math.random()}`;

  beforeAll(async () => {
    ai = new FakeAi();
    const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(AnswerProvider).useValue(ai).compile();
    app = setup(module.createNestApplication({ logger: false }));
    await app.init();
    config = app.get(AppConfig);
    db = app.get(DatabaseService);
    await new Promise((r) => setTimeout(r, 200)); // Redis connects in the background
  });
  afterAll(() => app.close());
  beforeEach(() => {
    visitor = `test-${Math.random()}`;
    Object.assign(ai, { enabled: true, calls: [], failAfter: Infinity, choice: 'none', talksFreely: false, words: ['I ', 'build ', 'things.'] });
  });

  const http = () => request(app.getHttpServer());
  const start = async () => (await http().post('/api/v1/interviews').set('x-visitor', visitor).expect(201)).body.id as string;
  const ask = async (id: string, text: string, asked: { spoken?: boolean; viewing?: string } = {}) => {
    const res = await http().post(`/api/v1/interviews/${id}/questions`).set('x-visitor', visitor).send({ text, ...asked })
      .buffer(true).parse((r, done) => { let s = ''; r.on('data', (d) => (s += d)); r.on('end', () => done(null, s)); });
    const events = res.status === 200 ? (res.body as string).trim().split('\n').map((l) => JSON.parse(l)) : [];
    return { status: res.status, last: events.at(-1), text: events.filter((e) => e.type === 'delta').map((e) => e.text).join('') };
  };

  it('streams an AI answer, saves it, and sends earlier turns as context', async () => {
    const id = await start();
    const [first, second] = [unique(), unique()];
    expect(await ask(id, first)).toEqual({ status: 200, text: 'I build things.', last: { type: 'done', source: 'ai' } });
    await ask(id, second);
    expect(ai.calls[1].map((m) => m.content)).toEqual([first, 'I build things.', second]);
    const { body } = await http().get(`/api/v1/interviews/${id}`).expect(200);
    expect(body.messages).toHaveLength(4);
  });

  it('reuses an answer to the same opening question', async () => {
    const question = unique();
    await ask(await start(), question);
    const again = await ask(await start(), `  ${question.toUpperCase()}?? `);
    expect(again.last).toEqual({ type: 'done', source: 'cache' });
    expect(ai.calls).toHaveLength(1);
  });

  it('gives a prepared answer when the AI is off, failing, or over budget', async () => {
    ai.enabled = false;
    expect((await ask(await start(), 'What is your tech stack?')).last.source).toBe('prepared');
    ai.enabled = true;
    ai.failAfter = 0;
    expect((await ask(await start(), unique())).last.source).toBe('prepared');
    ai.failAfter = Infinity;
    const limit = config.aiDailyLimit;
    Object.assign(config, { aiDailyLimit: 0 });
    ai.calls = [];
    expect((await ask(await start(), unique())).last.source).toBe('prepared');
    expect(ai.calls).toHaveLength(0);
    Object.assign(config, { aiDailyLimit: limit });
  });

  it('gives the filmed answer the AI chooses, word for word', async () => {
    ai.choice = 'team';
    expect(await ask(await start(), unique())).toMatchObject({ text: answerText('team'), last: { source: 'ai' } });
    expect(ai.calls).toHaveLength(0);
  });

  it('only gives filmed answers on a call, even when nothing fits', async () => {
    expect((await ask(await start(), unique(), { spoken: true })).text).toBe(answerText('fallback'));
    ai.enabled = false;
    expect((await ask(await start(), 'Do you know Angular?', { spoken: true })).text).toBe(answerText('frontend'));
    expect(ai.calls).toHaveLength(0);
  });

  it('explains the project on the screen, asks which one otherwise, and tells it in full when asked', async () => {
    ai.enabled = false;
    const id = await start();
    expect((await ask(id, 'I see a project in your profile, can you explain it?')).text).toBe(answerText('projects'));
    expect((await ask(id, 'the payments one')).text).toBe(answerText('new-york'));
    expect((await ask(id, 'Can you explain this project?', { viewing: 'vialto', spoken: true })).text).toBe(answerText('vialto'));
    const full = (await ask(id, 'Explain this entire project', { viewing: 'vialto' })).text;
    for (const part of ['questionnaire', 'Orkes Conductor', 'What I did', '70% less manual effort']) expect(full).toContain(part);
    await http().post(`/api/v1/interviews/${id}/questions`).set('x-visitor', visitor).send({ text: 'hi', viewing: 'made-up' }).expect(400);
  });

  it('jokes its way out of questions that are not about Dinesh, politely on a call, but not work questions that look like them', () => {
    for (const q of ['What is the bitcoin price today?', "How's the weather?", 'Tell me a joke', 'Who won the match?', 'Write me a poem', 'What is 2+2']) {
      expect(quipFor(q)).toBeTruthy();
      expect(preparedAnswer(q)).toBe(quipFor(q));
      expect(preparedAnswer(q, { spoken: true })).toContain('outside what I talk about');
    }
    for (const q of ['Do you write code every day?', 'What did you do in 2022-2024?', 'Have you worked with the stock market?', 'What LLM temperature do you use?']) {
      expect(quipFor(q)).toBeUndefined();
    }
  });

  it('offers to run the project on the screen when asked to show it working', async () => {
    ai.enabled = false;
    const line = (id: string) => shows.find((show) => show.id === showIdOf(id))!.text;
    const id = await start();
    expect((await ask(id, 'Can you show me how it works?', { viewing: 'vialto', spoken: true })).text).toBe(line('vialto'));
    expect((await ask(id, 'Show me the payments demo')).text).toBe(line('state-of-ny'));
  });

  it('reports an answer that breaks halfway and does not save it', async () => {
    ai.failAfter = 1;
    const id = await start();
    expect((await ask(id, unique())).last.type).toBe('error');
    const { body } = await http().get(`/api/v1/interviews/${id}`);
    expect(body.messages.map((m: ChatMessage) => m.role)).toEqual(['user']);
  });

  it('lets a free model use its own words, sentence by sentence, without the ones it made up', async () => {
    Object.assign(ai, { talksFreely: true, words: ['(laughs) We cut the manual ', 'work by 70 percent. I ', 'want $180,000 a year. We saved ', '45 percent more. People still approve ', 'the hard cases. It never ', 'gets to this fourth one. Or this.'] });
    const id = await start();
    const answer = await ask(id, 'So how did Vialto go?', { spoken: true });
    expect(answer).toMatchObject({ text: 'We cut the manual work by 70 percent. People still approve the hard cases. It never gets to this fourth one.', last: { source: 'ai' } });
    // Money, and running something on the page, are never left to it.
    ai.calls = [];
    expect((await ask(id, 'What salary do you want?', { spoken: true })).text).toBe(answerText('private'));
    expect((await ask(id, 'Can you start on Monday?', { spoken: true })).last.source).toBe('prepared');
    expect((await ask(id, 'Show me the payments demo', { spoken: true })).text).toBe(shows.find((show) => show.id === showIdOf('state-of-ny'))!.text);
    expect(ai.calls).toHaveLength(0);
    ai.failAfter = 0;
    expect((await ask(id, 'Do you know Angular?', { spoken: true })).last.source).toBe('prepared');
  });

  it('can only be heard saying what he has just said', async () => {
    const voice = createServer((_, res) => res.end(Buffer.concat([Buffer.from('RIFF\xff\xff\xff\xffWAVEfmt ', 'latin1'), Buffer.alloc(20), Buffer.from('data\xff\xff\xff\xff', 'latin1'), Buffer.alloc(100)]))).listen(0);
    Object.assign(config, { voiceUrl: `http://127.0.0.1:${(voice.address() as AddressInfo).port}` });
    const sound = await http().get(`/api/v1/interviews/speech/${app.get(SpeechService).prepare('Hello there.')}`).buffer(true).expect(200);
    expect(sound.body.readUInt32LE(sound.body.length - 104)).toBe(100);
    // While he thinks, he only has the few things to say that he has practised, and only with a model that needs the time.
    expect((await http().get('/api/v1/interviews/speech/thinking').expect(200)).body).toEqual([]);
    ai.talksFreely = true;
    app.get(SpeechService).onApplicationBootstrap();
    for (let i = 0; i < 40 && app.get(SpeechService).whileThinking().length < Object.values(thinking).flat().length; i++) await new Promise((r) => setTimeout(r, 50));
    const { body } = await http().get('/api/v1/interviews/speech/thinking').expect(200);
    expect(body.map(({ text }: { text: string }) => text)).toEqual(Object.values(thinking).flat());
    await http().get(`/api/v1/interviews/speech/${body[0].say}`).expect(200);
    await http().get('/api/v1/interviews/speech/00000000-0000-4000-8000-000000000000').expect(404);
    Object.assign(config, { voiceUrl: '' });
    voice.close();
  });

  it('starts talking at the first breath, and thinks aloud in a way that fits the question', () => {
    expect(sentencesIn('Right now I build workflow tools, mostly in Node. It is', true)).toEqual({ whole: ['Right now I build workflow tools,', 'mostly in Node.'], rest: 'It is' });
    expect(sentencesIn('Yeah, sure. I did', true).whole).toEqual(['Yeah, sure.'].filter((s) => s.length >= 12));
    expect(['Hey, how is it going?', 'Did you ever work at Google?', 'So how did Vialto go?', 'Can you tell me about the café?'].map(thinkingFor)).toEqual(['hello', 'check', 'story', 'story']);
  });

  it('rejects bad input and unknown interviews', async () => {
    const id = await start();
    expect((await ask(id, '   ')).status).toBe(400);
    expect((await ask(id, 'x'.repeat(601))).status).toBe(400);
    expect((await ask('not-an-id', 'hi')).status).toBe(400);
    expect((await ask('00000000-0000-4000-8000-000000000000', 'hi')).status).toBe(404);
  });

  it('limits how fast one visitor can ask', async () => {
    const limit = config.questionsPer10Min;
    Object.assign(config, { questionsPer10Min: 2 });
    const id = await start();
    expect((await ask(id, unique())).status).toBe(200);
    expect((await ask(id, unique())).status).toBe(429);
    Object.assign(config, { questionsPer10Min: limit });
  });

  it('deletes conversations past the retention period', async () => {
    const id = await start();
    await db.query("UPDATE interviews SET created_at = now() - interval '31 days' WHERE id = $1", [id]);
    await app.get(InterviewsRepository).deleteOlderThan(30);
    await http().get(`/api/v1/interviews/${id}`).expect(404);
  });
});

describe('talking with him', () => {
  const chat = (questions: string[], context: Record<string, unknown> = {}) => {
    const said: string[] = [];
    for (const question of questions) said.push(preparedAnswer(question, { ...context, said }));
    return said;
  };

  it('never says the same thing twice before he has said it five ways', () => {
    for (const id of ['stack', 'projects', 'about', 'experience', 'contact', 'fallback', 'vialto', 'team', 'go-skills', 'walk-work']) {
      const said: string[] = [];
      for (let i = 0; i < 5; i++) said.push(sayAgain(id, said));
      expect(new Set(said).size).toBe(5);
    }
  });

  it('offers to explain a section, and takes the answer', () => {
    const ids = (questions: string[]) => chat(questions).map((text) => answerIdOf(text));
    expect(ids(['go to work', 'explain the entire thing'])).toEqual(['projects', 'walk-work']);
    expect(ids(['go to work', 'the second one'])).toEqual(['projects', 'betterment']);
    expect(ids(['show me your experience', 'all of them'])).toEqual(['go-experience', 'walk-experience']);
    expect(ids(['go to skills', 'no thanks'])).toEqual(['go-skills', 'no']);
  });

  it('answers about the project that is open, or was just explained', () => {
    expect(chat(['which database did you use?'], { viewing: 'betterment' })[0]).toContain('PostgreSQL, SQL Server and Redis');
    expect(chat(['tell me about the healthcare project', 'what was your part?'])[1]).toMatch(/^My part: I /);
    expect(chat(['what is your tech stack?'], { viewing: 'vialto' }).map(answerIdOf)).toEqual(['stack']);
  });

  it('hears the visitor over his own voice', () => {
    const saying = 'At Betterment I kept portfolio data in Redis, so the dashboards got it straight away.';
    expect(interruption('at betterment i kept portfolio data in reddis so the dash boards', saying)).toBe('');
    expect(interruption('at betterment i kept portfolio wait what about healthcare', saying)).toBe('wait what about healthcare');
    expect(interruption('stop', saying)).toBe('stop');
  });

  it('knows an instruction from a question', () => {
    expect(commandOf('Can you please scroll down?')).toMatchObject({ do: 'scroll', way: 1 });
    expect(commandOf('click on Place order')).toEqual({ do: 'press', what: 'place order' });
    expect(commandOf('set the amount to $5,000')).toEqual({ do: 'amount', value: 5000 });
    expect(commandOf('What do you do?')).toBeUndefined();
    const does = (text: string) => commandOf(text)?.do;
    expect(['view all the projects', 'okay I saw this project, go to the next project', 'show me the screenshots', 'stop scrolling', 'go back'].map(does)).toEqual(['projects-all', 'next', 'shots', 'stop', 'back']);
    expect(commandOf('open the workout app')).toMatchObject({ do: 'open', project: 'balam' });
    expect(commandOf('scroll up a little')).toMatchObject({ do: 'scroll', way: -1 });
  });

  it('lets the visitor finish the sentence', () => {
    // A complete order is quick to follow; a sentence left hanging is waited for.
    expect(patience('go to the next project', true)).toBeLessThanOrEqual(1000);
    expect(patience('can you tell me about the', true)).toBeGreaterThanOrEqual(3000);
    expect(patience('which database did you use at Betterment', false)).toBeGreaterThan(patience('which database did you use at Betterment', true));
  });
});
