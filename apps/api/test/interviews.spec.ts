import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { NAMED_DOOR, isNoPlace, sectionAsked, projectMeant, notesToSelf, stepsIn, throughDoor, answerIdOf, answerText, commandOf, interruption, wentOnAfter, respect, patience, preparedAnswer, quipFor, sayAgain, showIdOf, shows, thinking, thinkingFor, sentencesIn, guidedAnswer, notesFor, projects, stopsNow, walks, lineKey, lineOf, mend, bestHeard, openingsUsed, fitToSay, saidBefore, asksTooMuch, mayAsk, settledAnswer, videosIn } from '@portfolio/profile';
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
  write() {
    return this.stream([]);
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

  it('does not let the model repeat itself', async () => {
    Object.assign(ai, { talksFreely: true, words: ['Honestly, it was the documents. They came in every shape. '] });
    const id = await start();
    expect((await ask(id, 'So what was hard about Vialto then?', { spoken: true })).text).toBe('Honestly, it was the documents. They came in every shape.');
    ai.words = ['Honestly, it was the documents. And the scans were crooked too. '];
    expect((await ask(id, 'So what else was hard about it?', { spoken: true })).text).toBe('And the scans were crooked too.');
    expect(saidBefore('It was fun!', ['It was fun.'])).toBe(false); // short ones may come back
    expect(openingsUsed(['Honestly, it was hard.', 'Oh, sure.'])).toBe('[Do not begin with "Honestly, it" or "Oh, sure".]');
  });

  it('lets a free model use its own words, sentence by sentence, without the ones it made up', async () => {
    Object.assign(ai, { talksFreely: true, words: ['(laughs) We cut the manual ', 'work by 70 percent. I ', 'want $180,000 a year. We saved ', '45 percent more. People still approve ', 'the hard cases. It never ', 'gets easier, trust me. That was the fourth one. ', 'Then came a fifth thing. And a sixth thing too. And this is one too many.'] });
    const id = await start();
    const answer = await ask(id, 'So how did Vialto go?', { spoken: true });
    expect(answer).toMatchObject({ text: 'We cut the manual work by 70 percent. People still approve the hard cases. It never gets easier, trust me. That was the fourth one. Then came a fifth thing. And a sixth thing too.', last: { source: 'ai' } });
    // Money, and running something on the page, are never left to it.
    ai.calls = [];
    expect((await ask(id, 'What salary do you want?', { spoken: true })).text).toBe(answerText('private'));
    expect((await ask(id, 'Can you start on Monday?', { spoken: true })).last.source).toBe('prepared');
    expect((await ask(id, 'Show me the payments demo', { spoken: true })).text).toBe(shows.find((show) => show.id === showIdOf('state-of-ny'))!.text);
    expect(ai.calls).toHaveLength(0);
    ai.failAfter = 0;
    expect((await ask(id, 'Do you know Angular?', { spoken: true })).last.source).toBe('prepared');
  });

  it('opens the place the model names at once, and says so when there is none', async () => {
    Object.assign(ai, { talksFreely: true, words: ['OP', 'EN fit', 'ness. ', 'That app was fun. '] });
    const id = await start();
    const opened = await ask(id, 'I would love to see the thing you made for people who sweat', { spoken: true });
    expect(answerIdOf(opened.text)).toBe('open-balam');
    ai.words = ['That part involved ', 'a lot of water. '];
    expect(answerIdOf((await ask(id, 'Open the bathroom', { spoken: true })).text)).toBe('which-place');
  });

  it('asks to hear it again when the model can make nothing of it, and never says the code word', async () => {
    ai.talksFreely = true;
    ai.words = ['AG', 'AIN', '. I am guessing now that they meant something. '];
    const id = await start();
    const told = async () => (await ask(id, 'table seven green running', { spoken: true })).text;
    const [one, two] = [await told(), await told()];
    expect(answerIdOf(one)).toBe('say-again');
    expect(answerIdOf(two)).toBe('say-again-help');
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

  it('finds its way from loose words', () => {
    const goes = (text: string) => commandOf(text);
    for (const [text, project] of [['open the second one', projects[1].id], ['project number three', projects[2].id], ['open the tax one', 'vialto'], ['show me the project you did for investors', 'betterment'], ['Alpen Nexora CRM.', 'nexora'], ['show me vile toe', 'vialto']]) expect(goes(text)).toMatchObject({ do: 'open', project });
    for (const [text, way] of [['go to the next section', 1], ["what's below", 1], ['previous section', -1], ['show me the section before this', -1]] as const) expect(goes(text)).toEqual({ do: 'section', way });
    expect(goes('no not this one the other one')).toEqual({ do: 'next' });
    expect(goes('what else have you built')).toEqual({ do: 'projects-all' });
    expect(goes('bring me back to where I was')).toEqual({ do: 'back' });
    expect(goes('what is the second one about')).toBeUndefined();
    expect(goes('And another')).toBeUndefined();
    expect(goes('show me something else')).toEqual({ do: 'next' });
    expect(stepsIn('open the café and scroll down')).toEqual(['open the café', 'scroll down']);
    expect(stepsIn('close this and open the fitness app')).toBeUndefined();
    const says = (text: string) => answerIdOf(guidedAnswer(text, { spoken: true, voiced: true, said: [] })!);
    expect(says('how can I contact you')).toBe('went-contact');
    expect(says('open your github')).toBe('went-contact');
    expect(says('where did you work before')).toBe('went-experience');
    expect(says('can you show me your latest job')).toBe('at-vialto');
    expect(says('give me a tour')).toBe('walk-site');
  });

  it('hears a visitor whose browser cannot, and keeps nothing', async () => {
    expect((await http().get('/api/v1/interviews/hearing').expect(200)).body).toEqual({ ready: false });
    await http().post('/api/v1/interviews/hearing').set('content-type', 'application/octet-stream').send(Buffer.alloc(3200)).expect(503);
    const sizes: number[] = [];
    const ears = createServer((request, response) => {
      let size = 0;
      request.on('data', (piece: Buffer) => (size += piece.length)).on('end', () => {
        if (request.method === 'POST') sizes.push(size);
        response.end(JSON.stringify({ ready: true, text: 'Open the café.' }));
      });
    }).listen(0);
    Object.assign(config, { voiceUrl: `http://127.0.0.1:${(ears.address() as AddressInfo).port}` });
    try {
      expect((await http().get('/api/v1/interviews/hearing')).body).toEqual({ ready: true });
      const { body } = await http().post('/api/v1/interviews/hearing').set('content-type', 'application/octet-stream').send(Buffer.alloc(3200)).expect(200);
      expect(body).toEqual({ text: 'Open the café.' });
      expect(sizes).toEqual([3200]);
      await http().post('/api/v1/interviews/hearing').set('content-type', 'application/octet-stream').send(Buffer.alloc(900_000)).expect(413);
      expect(sizes).toHaveLength(1);
    } finally {
      Object.assign(config, { voiceUrl: '' });
      ears.close();
    }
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
    expect(ids(['go to work', 'the second one'])).toEqual(['projects', projects[1].id]);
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

  it('does not take his own thinking aloud for the visitor', () => {
    const asked = 'what do you know about role based access control';
    // The microphone hears "Umm, let me think." come out of the speakers, right or wrong.
    for (const echo of ['umm let me think', 'am late meeting', 'home let me sink', 'a lemon tea']) expect([echo, wentOnAfter(asked, `${asked} ${echo}`, ' Umm, let me think.')]).toEqual([echo, '']);
    // The visitor really going on, before he mumbles and after.
    expect(wentOnAfter(asked, `${asked} in your healthcare project`, '')).toBe('in your healthcare project');
    expect(wentOnAfter(asked, `${asked} and how did you use it in healthcare`, ' Umm, let me think.')).toContain('healthcare');
    expect(wentOnAfter(asked, `${asked} wait`, ' Umm, let me think.')).toBe('wait');
    expect(wentOnAfter(asked, asked, '')).toBe('');
  });

  it('stays quiet for five seconds after a question, and follows an order at once', () => {
    expect(respect('what do you know about role based access control')).toBe(5000);
    expect(respect('yes please')).toBeLessThan(5000);
    expect(respect('go to the next project')).toBe(0);
  });

  it('puts no tool at a company where he did not use it, and tells no incident that never was', () => {
    for (const wrong of ['I used Kafka for events at Betterment.', 'I used hooks a lot for the dashboards at State of NY.', 'We looked into GraphQL at Vialto Partners.', 'I remember when a service got stuck.', 'We had a situation where payments stopped.']) expect([wrong, fitToSay(wrong)]).toEqual([wrong, '']);
    expect(fitToSay('I used it for transaction updates across Betterment.', 'Why did you use Kafka?')).toBe('');
    for (const right of ['At Vialto we used Kafka for messages.', 'At Betterment it was Azure Service Bus.', 'I did not use Kafka at Betterment.', 'At Vialto Partners we used RBAC with Azure AD.', 'The café site is built with React.', 'Kafka is like a log that many services read.']) expect(fitToSay(right)).toBe(right);
    expect(notesFor('How does Kafka work and why did you use it?')).toContain('Vialto Partners. Name no other');
    expect(notesFor('Tell me about a time you handled a production issue')).toContain('Grafana');
  });

  it('knows access control by all its names, also without the free model', () => {
    for (const question of ['What do you know about the role-based control?', 'what do you know about role based access control', 'do you know RBAC', 'how does JWT authentication work', 'how do you handle user permissions', 'explain role based access']) expect([question, answerIdOf(preparedAnswer(question, { spoken: true }))]).toEqual([question, 'security']);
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

  it('knows which project is meant, however it is said', () => {
    const opens = (text: string) => { const order = commandOf(text); return order?.do === 'open' ? order.project : order?.do; };
    expect(['I want to view the project cafe project', 'um, right now I want to view one of the project, the café project', 'let us go to the coffee shop website'].map(opens)).toEqual(['betwen-us', 'betwen-us', 'betwen-us']);
    expect(['I want to see the fitness project', 'can we look at the gym app', 'not this one, the fitness one', 'I saw the cafe project now show me the fitness one'].map(opens)).toEqual(['balam', 'balam', 'balam', 'balam']);
    expect(['open the sales project', 'show me the insurance claims project', 'I am interested in the trading project', 'take me to the AI workflow project', 'can you show me the project you built for the government'].map(opens)).toEqual(['nexora', 'healthcare', 'betterment', 'vialto', 'state-of-ny']);
    // Asking about one is not asking for it to be opened.
    expect(['how did you build the cafe project', 'tell me about the fitness project', 'what did you do at Vialto', 'open the Vialto job', "don't open the cafe project"].map(opens)).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it('understands accents, bad guesses of the browser, and typing slips', () => {
    const does = (text: string) => { const order = commandOf(text); return order?.do === 'open' ? order.project : order?.do; };
    expect(['open the kafe projekt', 'shoe me between as', 'i vant to see phitness project', 'open bolam', 'show me nex aura', 'go to violet o', 'take me to better mint', 'go to hell care project', 'open the new yolk project'].map(does)).toEqual(['betwen-us', 'betwen-us', 'balam', 'balam', 'nexora', 'vialto', 'betterment', 'healthcare', 'state-of-ny']);
    expect(['iskroll down', 'school down', 'istop here', 'oh vait', 'nest project', 'precious project', 'go bag'].map(does)).toEqual(['scroll', 'scroll', 'stop', 'stop', 'next', 'previous', 'back']);
    // Ordinary words stay what they are.
    for (const text of ['I still like silver roads and flowers', 'we protect patients', 'who won the match']) expect(mend(text)).toBe(text);
    expect(bestHeard(['hope in the can fee', 'open the cafe'])).toBe('open the cafe');
    expect(bestHeard(['what is it', 'open it'])).toBe('what is it');
  });

  it('says where it is going, and asks what is wanted there', () => {
    const go = (text: string, said: string[] = []) => guidedAnswer(text, { spoken: true, voiced: true, said }) ?? '';
    expect(go('open work')).toMatch(/opening my work\. .*open\..*\?$/);
    const there = go('open the certifications', [go('open work')]);
    expect(there).toContain('my certifications are open');
    expect(answerIdOf(go('yes', [there]))).toBe('walk-certificates');
    expect(answerIdOf(go('yes', [go('open work')]))).toBe('walk-work');
  });

  it('changes the volume, and pauses, mutes, ends and starts a call when asked', () => {
    const does = (text: string) => commandOf(text);
    expect(['speak up', 'turn it down a little', 'you are too loud', 'volume to 30 percent', 'mute yourself'].map(does)).toEqual([
      { do: 'volume', by: 0.3 }, { do: 'volume', by: -0.15 }, { do: 'volume', by: -0.3 }, { do: 'volume', to: 0.3 }, { do: 'volume', to: 0 },
    ]);
    expect(['pause the call', 'put me on hold', 'mute me', 'unmute', 'cut the call', 'redial', 'call me again', 'pause'].map((text) => does(text)?.do)).toEqual(['hold', 'hold', 'mute', 'unmute', 'hang-up', 'call', 'call', 'stop']);
    expect(does('what volume of transactions was it')).toBeUndefined();
  });

  it('never answers "I don\'t know" or "say that again" in the same words until all are used', () => {
    for (const [question, id] of [['what is your shoe size then', 'not-known'], ['mumble mumble', 'fallback']]) {
      const said: string[] = [];
      for (let i = 0; i < 9; i++) said.push(preparedAnswer(question, { spoken: true, voiced: true, said }));
      expect(new Set(said).size).toBe(9);
      expect(answerIdOf(said[0])).toBe(id);
    }
  });

  it('stops when told to in any words, and only then', () => {
    for (const text of ['oh stop here', 'oh wait', 'oh wait, please wait here', 'wait wait', 'hold on a second', 'okay stop', 'scroll down oh stop here']) expect([text, stopsNow(text)]).toEqual([text, true]);
    for (const text of ['wait, what is this?', 'oh okay scroll down', 'stop the call', 'oh wait scroll up a bit', 'how do you stop fraud']) expect([text, stopsNow(text)]).toEqual([text, false]);
    expect(commandOf('oh okay, scroll down')).toMatchObject({ do: 'scroll', by: 'on', way: 1 });
    expect(commandOf('scroll down slowly')).toMatchObject({ by: 'on', pace: 'slow' });
    expect(commandOf('okay take me there')).toEqual({ do: 'there' });
  });

  it('asks what to do with a project that has just opened, and does what the visitor chooses', () => {
    const say = (text: string, said: string[], viewing = 'balam') => answerIdOf(guidedAnswer(text, { spoken: true, viewing, said }) ?? '');
    expect(say('I want to see the fitness project', [], 'vialto')).toBe('open-balam');
    expect(say('next project', [])).toBe('open-balam');
    const asked = [sayAgain('open-balam')];
    expect(asked[0]).toMatch(/walk|full/);
    expect(['explain it', 'yes', 'walk me through the entire project', 'show me how it works', 'I have a question', 'no, just looking'].map((text) => say(text, asked))).toEqual(['balam', 'balam', 'through-balam', 'show-balam', 'ask-away', 'look-around']);
    expect(say('how did you build it', asked)).toBeUndefined(); // a real question is answered as one
    expect(say('yes', [sayAgain('end-balam')])).toBe('show-balam');
  });

  it('can walk through every project, and each line belongs to one of them', () => {
    for (const { id } of projects) {
      for (const stop of [`open-${id}`, `through-${id}`, ...walks[`through-${id}`]]) {
        const line = sayAgain(stop);
        expect(answerIdOf(line)).toBe(stop);
        expect(lineOf(lineKey(line)!)).toBe(line);
      }
    }
    expect(notesFor('what did you build it with?', 'balam')).toContain('React Native');
    expect(notesFor('who are you?')).toBe('');
  });

  it('makes nothing up about his life or his tools, and asks something back only now and then', () => {
    const settled = (text: string) => answerIdOf(settledAnswer(text, { spoken: true, said: [] }) ?? '');
    expect(['Do you have a dog?', 'what is your shoe size', 'are you married', 'Did the owners like it?'].map(settled)).toEqual(['not-known', 'not-known', 'not-known', 'not-known']);
    expect(settled('blue the for carrot when')).toBe('say-again');
    expect(['who is this for and how does it work', 'what are you good at', 'do you know Java'].map(settled)).toEqual([undefined, undefined, undefined]);
    expect(notesFor('do you know Java?')).toContain('not worked with Java');
    expect(notesFor('do you know JavaScript?')).toBe('');
    expect(notesFor('Can I use it without an account?', 'balam')).toContain('without an account');
    expect(mayAsk(['Sure. Want to see it?', 'It took a while.'])).toBe(false);
    expect(mayAsk(['Sure. Want to see it?', 'It took a while.', 'Mostly React.'])).toBe(true);
    expect(asksTooMuch('What about you?', ['Really?'], 'It was fun.')).toBe(true);
    expect(asksTooMuch('Which one do you mean?', ['Really?'], '')).toBe(false);
  });

  it('matches what it heard to what he knows, and asks nicely when nothing fits', () => {
    const asked = (text: string, said: string[] = []) => settledAnswer(text, { spoken: true, said });
    for (const [heard, meant] of [['open the sartifications', 'certificates'], ['tell me about your eggs perience', 'your experience'], ['show me the ad you caisson', 'education'], ['your tech stag', 'tech stack']]) expect(mend(heard)).toContain(meant);
    for (const fine of ['are you satisfied with it', 'the location of the office', 'take stock of it', 'she was certified']) expect(mend(fine)).toBe(fine);
    // No rule knows it, so the model is asked whether they want to go somewhere, and answers with a word for the place.
    expect(asked('open the kitchen')).toBeUndefined();
    expect(notesToSelf('switch to that restaurant thing', [])).toContain('OPEN');
    expect(notesToSelf('what was hard about this one', [])).not.toContain('OPEN');
    expect(answerIdOf(throughDoor('OPEN nothing', []))).toBe('which-place');
    expect(answerIdOf(throughDoor('OPEN cafe', [], true))).toBe('open-betwen-us');
    expect(answerIdOf(throughDoor('OPEN skills', [], true))).toBe('went-skills');
    expect(NAMED_DOOR.test('OPEN')).toBe(false);
    expect(NAMED_DOOR.test('OPEN caf')).toBe(false); // there may be more to come
    expect(NAMED_DOOR.test('OPEN cafe. That')).toBe(true);
    expect(isNoPlace('Open the bathroom.', 'That part involved')).toBe(true);
    expect(isNoPlace('open the kitchen', 'OPEN cafe.')).toBe(false);
    expect(isNoPlace('open the discussion about how you test things', 'We tested')).toBe(false);
    expect(sectionAsked('move to where i can find your mail')).toBe('go-contact');
    expect(projectMeant('let me look at the one for hospitals')).toBe('healthcare');
    expect(asked('open something interesting')).toBeUndefined();
    for (const made of ['The owners really loved how it felt.', 'They usually say I keep things clean.']) expect(fitToSay(made)).toBe('');
    for (const true_ of ['People still approve the hard cases.', 'I like how it turned out.', 'People can order in two taps.']) expect(fitToSay(true_)).toBe(true_);
    expect(answerIdOf(settledAnswer('Did the owners like it?', { spoken: true, viewing: 'betwen-us' })!)).toBe('not-known');
    for (const jumble of ['table seven green running', 'purple monkey seven dish', 'floor window eating sixteen paper', 'uh the thing with']) expect([jumble, answerIdOf(asked(jumble) ?? '')]).toEqual([jumble, 'say-again']);
    for (const fine of ['that is really cool', 'I run a small bakery', 'my name is Ramesh', 'sounds good to me', 'what about scaling', 'and after that', 'is it raining there', 'tell me something nice', 'explain the retry thing', 'why Node']) expect([fine, asked(fine)]).toEqual([fine, undefined]);
    const first = asked('blue the for carrot when')!;
    expect(first).toMatch(/^Sorry, can you repeat/);
    expect(answerIdOf(asked('blue the for carrot when', [first])!)).toBe('say-again-help');
    expect(answerIdOf(asked('blue the for carrot when', [first, 'Mostly React.'])!)).toBe('say-again');
  });

  it('lets the visitor finish the sentence', () => {
    // A complete order is quick to follow; a sentence left hanging is waited for.
    expect(patience('go to the next project', true)).toBeLessThanOrEqual(1000);
    expect(patience('can you tell me about the', true)).toBeGreaterThanOrEqual(3000);
    expect(patience('which database did you use at Betterment', false)).toBeGreaterThan(patience('which database did you use at Betterment', true));
  });
  it('knows his videos, and reads them from his channel', () => {
    const order = (said: string) => { const command = commandOf(said); return command && ('id' in command ? command.id : command.do); };
    for (const said of ['show me your videos', 'open the youtube page', 'open youtube videos', 'show me all your shorts', 'can you show me your youtube videos please']) expect([said, order(said)]).toEqual([said, 'videos']);
    for (const said of ['play the latest video', 'show me your latest short', 'play a youtube video', 'play one of your videos', 'play the newest short']) expect([said, order(said)]).toEqual([said, 'play-video']);
    for (const said of ['open your youtube channel', 'take me to your channel', 'subscribe to your channel', 'go to youtube']) expect([said, order(said)]).toEqual([said, 'channel']);
    expect(order('play the video')).toBe('ad'); // the one of the project that is open
    expect(order('next video')).toBe('next');
    expect(order('next page')).toBe('next');
    expect(order('go to the projects page')).toBe('projects-all');
    expect(answerIdOf(preparedAnswer('do you have a youtube channel?'))).toBe('videos');
    expect(answerIdOf(preparedAnswer('do you make any videos'))).toBe('videos');
    const feed = `<feed><title>Videos</title><entry><yt:videoId>zH_9JeMdhuw</yt:videoId><title>AI &amp; you &#39;now&#x27;</title><published>2026-12-28T23:17:41+00:00</published><media:statistics views="185"/></entry><entry><title>No id</title></entry></feed>`;
    expect(videosIn(feed, true)).toEqual([{ id: 'zH_9JeMdhuw', title: "AI & you 'now'", at: '2026-12-28T23:17:41+00:00', short: true, views: 185, seconds: 39 }]);
    expect(videosIn('<html>sorry</html>', false)).toEqual([]);
  });
});
