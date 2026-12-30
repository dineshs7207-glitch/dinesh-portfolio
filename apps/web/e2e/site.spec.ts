import { expect, test, type Page } from '@playwright/test';
import script from '../../../packages/profile/src/answers.json';
import { person, projects, websites } from '@portfolio/profile';

/** Stand-ins for the browser's speech features, which need a real microphone and speaker. `hear` is what the visitor says next, `interrupt` what they say over him. */
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.hear = [];
    w.interrupt = [];
    w.said = [];
    // Everything he can be heard saying is a film playing with its sound on. The browser's own voice must stay unused.
    document.addEventListener('playing', ({ target }) => { const v = target as HTMLVideoElement; if (!v.muted) w.said.push(v.src.split('/').pop()); }, true);
    Object.defineProperty(window, 'speechSynthesis', { value: { speak: () => w.said.push('BROWSER VOICE'), getVoices: () => [], cancel: () => undefined } });
    w.SpeechRecognition = class {
      onresult: any; onend: any; continuous = false; on = false;
      static busy = false; // the visitor waits to be answered before saying the next thing
      start() {
        this.on = true;
        const step = (ms: number, run: () => void) => setTimeout(() => this.on && run(), ms);
        const hear = (text: string, isFinal: boolean) => this.onresult?.({ results: [Object.assign([{ transcript: text }], { isFinal })] });
        const listen = (waited = 0) => {
          const words: string | undefined = w.SpeechRecognition.busy ? undefined : (this.continuous && document.querySelector('.state')?.textContent?.includes('Speaking') ? w.interrupt : w.hear).shift();
          if (words === undefined) return waited >= 1000 && !this.continuous ? this.end() : void step(100, () => listen(waited + 100));
          if (!words) return this.end(); // the browser gave up
          w.SpeechRecognition.busy = true;
          // "a ... b" is said with a pause in the middle.
          const late = words.includes(' .... '); // so long a pause that he has begun to think
          const [first, second] = words.split(/ \.{3,4} /);
          step(80, () => hear(first.slice(0, 6), false));
          step(200, () => hear(first, true));
          if (second) step(late ? 3600 : 1300, () => hear(`${first} ${second}`, true));
          if (!this.continuous) step(second ? 1450 : 350, () => this.end());
        };
        step(100, () => listen()); // by then the page shows whether he is speaking
      }
      end() { this.on = false; this.onend?.(); }
      abort() { w.SpeechRecognition.busy = false; if (this.on) this.end(); }
    };
  });
}

const answers = (page: Page) => page.locator('.log .a');
const box = (page: Page) => page.getByLabel('Your message');
const said = (page: Page) => page.evaluate(() => (window as any).said as string[]);
const willHear = (page: Page, ...words: string[]) => page.evaluate((list) => { (window as any).hear = list; }, words);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
const answer = (turn: number) => `Turn ${turn}. I build finance platforms.`;

async function startCall(page: Page) {
  await page.getByLabel("Call Dinesh's AI").click();
  await expect(page.getByText('Calling...')).toBeVisible();
}

const film = (page: Page) => page.locator('.film [data-on]').first();
const skipGreeting = (page: Page) => page.getByRole('button', { name: 'Jump in' }).click();

test.beforeEach(async ({ page }) => {
  await fakeSpeech(page);
  // The live project is a real website; the tests must not depend on it.
  await page.route('https://dineshs7207-glitch.github.io/**', (route) => route.fulfill({ contentType: 'text/html', body: '<button onclick="this.textContent=\'Tapped\'">Tap me</button>' }));
  page.on('pageerror', (error) => { throw error; });
});

test('answers a typed message in silence, and remembers it after a reload', async ({ page }) => {
  await page.goto('/talk');
  await box(page).fill(`Typed ${Math.random()}`);
  await box(page).press('Enter');
  await expect(answers(page).last()).toHaveText(answer(1));
  await page.waitForTimeout(300);
  expect(await said(page)).toEqual([]);
  await page.reload();
  await expect(answers(page).last()).toHaveText(answer(1));
  await box(page).fill('And another');
  await page.getByLabel('Send').click();
  await expect(answers(page).last()).toHaveText(answer(2));
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('.log p')).toHaveCount(1);
});

test('the microphone types what it hears and waits for send', async ({ page }) => {
  await page.goto('/talk');
  await willHear(page, `what is your stack ${Math.random()}`);
  await box(page).fill('Hello,');
  await page.getByLabel('Speak instead of typing').click();
  await expect(box(page)).toHaveValue(/^Hello, what is your stack 0/);
  await page.waitForTimeout(700);
  await expect(page.locator('.log .q')).toHaveCount(0);
  await page.getByLabel('Send').click();
  await expect(page.locator('.log .q')).toHaveText(/^Hello, what is your stack 0/);
  await expect(answers(page).last()).toHaveText(answer(1));
  await expect(page.getByLabel('Speak instead of typing')).toHaveAttribute('aria-pressed', 'false');
  expect(await said(page)).toEqual([]);
});

test('a new message interrupts the answer in progress', async ({ page }) => {
  await page.goto('/talk');
  await box(page).fill(`Answer slowly ${Math.random()}`);
  await box(page).press('Enter');
  await expect(answers(page).last()).toContainText('Turn 1.');
  await box(page).fill('Second');
  await box(page).press('Enter');
  await expect(answers(page).last()).toHaveText(answer(2));
  await page.waitForTimeout(3500);
  await expect(answers(page).nth(1)).not.toContainText('platforms');
});

test('a long chat stays below the face and fades out', async ({ page }) => {
  await page.goto('/talk');
  for (let turn = 1; turn <= 6; turn++) {
    await box(page).fill(`Message ${turn} ${Math.random()}`);
    await box(page).press('Enter');
    await expect(answers(page).last()).toHaveText(answer(turn));
  }
  const top = await page.locator('.log').evaluate((log) => log.getBoundingClientRect().top / window.innerHeight);
  expect(top).toBeGreaterThan(0.4);
  expect(await page.locator('.log').evaluate((log) => getComputedStyle(log).maskImage)).toContain('gradient');
});

test('a call goes back and forth until the visitor hangs up', async ({ page }) => {
  await page.goto('/talk');
  await willHear(page, `first ${Math.random()} film:hello`, '', 'nothing fits this');
  await startCall(page);
  await expect(film(page)).toHaveAttribute('src', '/films/greeting.mp4');
  await expect(page.locator('.caption')).toContainText("Hi, this is Dinesh's AI version.");
  await skipGreeting(page);
  await expect(film(page)).toHaveAttribute('src', '/films/hello.mp4');
  await expect(page.locator('.caption')).toContainText('Hi, good to meet you.');
  await page.getByRole('button', { name: 'Jump in' }).click();
  await expect(film(page)).toHaveAttribute('src', '/films/fallback.mp4', { timeout: 12_000 });
  await page.getByRole('button', { name: 'Jump in' }).click();
  expect(await said(page)).toEqual(['greeting.mp4', 'hello.mp4', 'fallback.mp4']);
  await expect(page.locator('.state')).toContainText('Listening');
  await page.getByRole('button', { name: 'Mute' }).click();
  await expect(page.locator('.state')).toContainText('You are muted');
  await willHear(page, 'nobody should hear this');
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'End call' }).click();
  await expect(page.locator('.log .q')).toHaveCount(2);
  await willHear(page, 'nor this');
  await page.waitForTimeout(800);
  await expect(page.locator('.log .q')).toHaveCount(2);
});

/** Four seconds that rise and fall like speech. */
function likeSpeech() {
  const rate = 12_000;
  const sound = Buffer.alloc(44 + rate * 4 * 2);
  sound.write('RIFF', 0, 'latin1'); sound.writeUInt32LE(sound.length - 8, 4); sound.write('WAVEfmt ', 8, 'latin1');
  [[16, 4], [1, 2], [1, 2], [rate, 4], [rate * 2, 4], [2, 2], [16, 2]].reduce((at, [value, size]) => sound.writeUIntLE(value, at, size), 16);
  sound.write('data', 36, 'latin1'); sound.writeUInt32LE(rate * 8, 40);
  for (let i = 0; i < rate * 4; i++) sound.writeInt16LE(Math.round(9000 * Math.sin(i / 9) * Math.max(0, Math.sin(i / 1500)) + 3000 * Math.sin(i / 2.3)), 44 + i * 2);
  return sound;
}

test('asked an interview question, he lets the visitor finish, then answers in full with his mouth moving', async ({ page, isMobile }) => {
  test.slow();
  const sound = likeSpeech();
  await page.route('**/api/interviews/speech/**', (route) => route.fulfill({ contentType: 'audio/wav', body: sound }));
  await page.route('**/api/interviews/speech/thinking', (route) => route.fulfill({ json: [{ text: 'Umm, let me think.', say: 'umm' }] }));
  let asked = 0;
  await page.route('**/api/interviews/*/questions', (route) => {
    asked = Date.now();
    const lines = ['It decides who can do what.', ' Every user gets a role, like clerk or manager.', ' The role holds the permissions, not the person.'];
    return route.fulfill({ contentType: 'application/x-ndjson', body: `${lines.map((text, i) => JSON.stringify({ type: 'delta', text, say: `line${i}`, about: 'security' })).join('\n')}\n{"type":"done","source":"ai"}\n` });
  });
  await page.addInitScript(() => {
    const w = window as any;
    w.faces = [];
    const play = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function (this: HTMLAudioElement) { if (this.src.startsWith('blob:')) { w.voice = this; w.began ??= Date.now(); } return play.call(this); };
    setInterval(() => {
      const film = document.querySelector<HTMLVideoElement>('.film [data-on]');
      if (w.voice && !w.voice.paused && w.voice.currentTime > 0.5 && w.voice.currentTime < 3.6) w.faces.push({ talks: !!film?.src.startsWith('blob:') && !film.paused, muted: film?.muted });
    }, 60);
  });
  await page.goto('/talk');
  await willHear(page, 'what do you know about role based access control');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.caption')).toContainText('It decides who can do what.', { timeout: 30_000 });
  // The answer was asked for early, and kept until the visitor had been quiet for a while. A phone waits before it asks.
  const waited = (await page.evaluate(() => (window as any).began as number)) - asked;
  if (!isMobile) expect(waited).toBeGreaterThan(2000);
  await expect(page.locator('.caption')).toContainText('The role holds the permissions', { timeout: 30_000 });
  await expect.poll(() => page.evaluate(() => (window as any).faces.length), { timeout: 20_000 }).toBeGreaterThan(100);
  const faces = await page.evaluate(() => (window as any).faces as { talks: boolean; muted: boolean }[]);
  expect(faces.every(({ muted }) => muted)).toBe(true);
  expect(faces.filter(({ talks }) => talks).length / faces.length).toBeGreaterThan(0.85);
});

test('told to open one project and then another, he says so with his mouth moving, and each opens like magic', async ({ page, isMobile }) => {
  test.slow();
  const sound = likeSpeech();
  await page.route('**/api/interviews/speech/**', (route) => route.fulfill({ contentType: 'audio/wav', body: sound }));
  await page.route('**/api/interviews/speech/thinking', (route) => route.fulfill({ json: [] }));
  await page.addInitScript(() => {
    const w = window as any;
    w.faces = [];
    w.magic = 0;
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = ((change: any) => { if (document.documentElement.dataset.magic === 'now') w.magic++; return start(change); }) as any;
    const play = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function (this: HTMLAudioElement) { if (this.src.startsWith('blob:')) w.voice = this; return play.call(this); };
    setInterval(() => {
      const film = document.querySelector<HTMLVideoElement>('#call .film [data-on]');
      if (w.voice && !w.voice.paused && w.voice.currentTime > 0.5 && w.voice.currentTime < 3.6) w.faces.push({ talks: !!film?.src.startsWith('blob:') && !film.paused, muted: film?.muted });
    }, 60);
  });
  await page.goto('/');
  await willHear(page, 'open the café project', 'open Balam project');
  await page.getByRole('button', { name: 'Call me now' }).click();
  if (!isMobile) await page.locator('#call').getByRole('button', { name: 'Jump in' }).click();
  await expect(page).toHaveURL(/project=betwen-us/, { timeout: 40_000 });
  await expect(page).toHaveURL(/project=balam/, { timeout: 40_000 });
  await expect(page.locator('.project .readme h2')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).faces.length), { timeout: 20_000 }).toBeGreaterThan(50);
  const faces = await page.evaluate(() => (window as any).faces as { talks: boolean; muted: boolean }[]);
  expect(faces.every(({ muted }) => muted)).toBe(true); // only one voice at a time
  expect(faces.filter(({ talks }) => talks).length / faces.length).toBeGreaterThan(0.8);
  expect(await page.evaluate(() => (window as any).magic)).toBe(2);
  await expect(page.locator('.sparks')).toHaveCount(0);
});

test('with the free model he says each new sentence aloud, and shows what it is about', async ({ page, isMobile }) => {
  const sound = Buffer.alloc(44 + 16_000); // one second of silence
  sound.write('RIFF', 0, 'latin1'); sound.writeUInt32LE(sound.length - 8, 4); sound.write('WAVEfmt ', 8, 'latin1');
  [[16, 4], [1, 2], [1, 2], [8000, 4], [16_000, 4], [2, 2], [16, 2]].reduce((at, [value, size]) => sound.writeUIntLE(value, at, size), 16);
  sound.write('data', 36, 'latin1'); sound.writeUInt32LE(16_000, 40);
  const heard: string[] = [];
  await page.route('**/api/interviews/speech/*', (route) => {
    heard.push(route.request().url().split('/').pop()!);
    return heard.at(-1) === 'lost' ? route.fulfill({ status: 404 }) : route.fulfill({ contentType: 'audio/wav', body: sound });
  });
  await page.route('**/api/interviews/speech/thinking', (route) => route.fulfill({ json: [{ text: 'Umm, let me see.', say: 'umm' }, { text: 'Yeah, so, um.', say: 'umm' }, { text: 'How do I put this.', say: 'umm' }] }));
  const line = (text: string, say: string) => JSON.stringify({ type: 'delta', text, say, about: 'vialto' });
  await page.route('**/api/interviews/*/questions', async (route) => {
    await new Promise((done) => setTimeout(done, 2200)); // the model takes its time
    await route.fulfill({
      contentType: 'application/x-ndjson',
      body: `${[line('Oh, that was a fun one.', 'one'), line(' It reads the forms for you.', 'lost'), line(' People still have the last word.', 'three'), '{"type":"done","source":"ai"}'].join('\n')}\n`,
    });
  });
  await page.goto('/');
  await willHear(page, 'what was that project like');
  await page.getByRole('button', { name: 'Call me now' }).click();
  await expect(page.locator('#call .state')).toContainText('Speaking');
  if (!isMobile) await page.locator('#call').getByRole('button', { name: 'Jump in' }).click(); // a phone's small window has no room for it
  const caption = page.locator('#call');
  await expect(caption).toContainText('Yeah, so, um.', { timeout: 20_000 }); // so he thinks aloud, instead of going quiet
  await expect(caption).toContainText('Oh, that was a fun one.', { timeout: 20_000 });
  await expect(page).toHaveURL(/project=vialto/);
  await expect(caption).toContainText('It reads the forms for you.'); // no sound for this one: shown to read
  await expect(caption).toContainText('People still have the last word.', { timeout: 8000 });
  await expect(page.locator('#call .state')).toContainText('Listening', { timeout: 8000 });
  expect(heard.filter((say) => say !== 'umm').sort()).toEqual(['lost', 'one', 'three']);
  await page.locator('#call').getByRole('button', { name: 'End call' }).click();
});

test('the visitor can jump in while the answer is being spoken', async ({ page }) => {
  await page.goto('/talk');
  await willHear(page, `jumped ${Math.random()} film:team`);
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.caption')).toContainText('jumped');
  await expect(page.locator('.caption')).toContainText('teams of six');
  await willHear(page, 'and again');
  await page.getByRole('button', { name: 'Jump in' }).click();
  await expect(page.locator('.caption')).toContainText('and again');
});

test('he answers on film: silent for a typed question, with his voice on a call', async ({ page }) => {
  await page.goto('/talk');
  await expect(film(page)).toHaveAttribute('src', '/films/idle.mp4');
  await box(page).fill('Tell me about yourself film:about');
  await box(page).press('Enter');
  await expect(film(page)).toHaveAttribute('src', '/films/about.mp4');
  const muted = () => film(page).evaluate((video: HTMLVideoElement) => video.muted);
  expect(await muted()).toBe(true);
  await page.getByRole('button', { name: 'Hear me say it' }).click();
  expect(await muted()).toBe(false);

  await willHear(page, 'how do you work film:team');
  await startCall(page);
  await skipGreeting(page);
  await expect(film(page)).toHaveAttribute('src', '/films/team.mp4');
  await expect(page.locator('.caption')).toContainText('teams of six');
  // He carries on in the small window while the page changes, then goes back to listening.
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page.locator('#call .film [data-on]').first()).toHaveAttribute('src', '/films/team.mp4');
  expect(await muted()).toBe(false);
  await expect(page.locator('#call .state')).toContainText('Listening', { timeout: 15_000 });
  await expect(film(page)).toHaveAttribute('src', '/films/idle.mp4');
  expect(new Set(await said(page))).toEqual(new Set(['about.mp4', 'greeting.mp4', 'team.mp4']));
});

test('on a call he opens the project he talks about, and takes the visitor to a section', async ({ page }) => {
  await page.goto('/talk');
  await willHear(page, `the workflow one ${Math.random()} film:vialto`);
  await startCall(page);
  await skipGreeting(page);
  await expect(film(page)).toHaveAttribute('src', '/films/vialto.mp4');
  await expect(page).toHaveURL('/talk'); // he finishes on the full screen first
  await page.getByRole('button', { name: 'Jump in' }).click();
  await expect(page).toHaveURL('/?project=vialto');
  await expect(page.getByRole('dialog', { name: /AI workflow automation/ })).toBeVisible();
  await willHear(page, `your certificates ${Math.random()} film:certificates`);
  await expect(page.locator('#call .film [data-on]').first()).toHaveAttribute('src', '/films/certificates.mp4');
  await expect(page.locator('.project')).toHaveCount(0);
  await expect(page.locator('#education')).toBeInViewport();
});

test('a typed answer offers the way to what it is about', async ({ page }) => {
  await page.goto('/talk');
  await box(page).fill(`Trades ${Math.random()} film:betterment`);
  await box(page).press('Enter');
  await page.getByRole('button', { name: 'Open this project' }).click();
  await expect(page).toHaveURL('/?project=betterment');
  await expect(page.getByRole('dialog', { name: /Trade validation/ })).toBeVisible();
  expect(await said(page)).toEqual([]);
});

test('every filmed answer has its film', async ({ request }) => {
  for (const { id } of script) expect((await request.head(`/films/${id}.mp4`)).status(), id).toBe(200);
});

test('a blocked microphone ends the call with a reason', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await page.goto('/talk');
  await page.getByLabel("Call Dinesh's AI").click();
  await expect(page.locator('.note')).toContainText('microphone is blocked');
  await expect(box(page)).toBeVisible();
});

/** Any browser but Chrome and Edge: our own server finds the words. `words` is what the visitor says. */
async function ownEars(page: Page, words: string[]) {
  // Somebody who speaks for a second, and is quiet for three.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const [tone, gate, out] = [context.createOscillator(), context.createGain(), context.createMediaStreamDestination()];
      gate.gain.value = 0;
      for (let i = 0; i < 40; i++) gate.gain.setValueAtTime(0.3, i * 4 + 1).setValueAtTime(0, i * 4 + 2);
      tone.connect(gate).connect(out);
      tone.start();
      return out.stream;
    };
  });
  const sizes: number[] = [];
  await page.route('**/api/interviews/hearing', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { ready: true } });
    sizes.push(route.request().postDataBuffer()?.length ?? 0);
    const listening = await page.locator('.state, .mic').first().textContent().catch(() => '');
    await route.fulfill({ json: { text: listening?.includes('Speaking') ? '' : (words.shift() ?? '') } });
  });
  return sizes;
}

/** Until it is the visitor's turn. A phone has no button to cut him short. */
async function letHimSpeak(page: Page) {
  const skip = page.locator('#call').getByRole('button', { name: 'Jump in' });
  await expect(page.locator('#call .state')).toContainText(/Speaking|Listening/, { timeout: 20_000 });
  if (await skip.isVisible()) await skip.click();
  await expect(page.locator('#call .state')).toContainText('Listening', { timeout: 40_000 });
}

test('where the browser is deaf after his first words, as Safari is, he still hears the visitor', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any;
    w.used = 0;
    w.webkitSpeechRecognition = w.SpeechRecognition = class { start() { w.used++; } abort() {} }; // starts, and never says a word
  });
  test.setTimeout(90_000);
  const sizes = await ownEars(page, ['Open the café project.']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  await letHimSpeak(page);
  await expect(page).toHaveURL(/project=betwen-us/, { timeout: 20_000 });
  expect(sizes[0]).toBeGreaterThan(3000);
  expect(sizes[0] % 2).toBe(0);
  expect(await page.evaluate(() => (window as any).used)).toBe(0);
  await page.getByRole('button', { name: 'End call' }).first().click();
});

test('without any speech recognition the microphone still types', async ({ page }) => {
  await page.addInitScript(() => { const w = window as any; w.webkitSpeechRecognition = w.SpeechRecognition = undefined; });
  await ownEars(page, ['What do you work on?']);
  await page.goto('/talk');
  await page.getByRole('button', { name: 'Speak instead of typing' }).click();
  await expect(box(page)).toHaveValue(/What do you work on\?/, { timeout: 15_000 });
});

test('by voice he goes from part to part of the page, and does two things at once', async ({ page }) => {
  test.setTimeout(150_000);
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  const inView = (id: string) => expect.poll(() => page.locator(`#${id}`).evaluate((part) => Math.abs(part.getBoundingClientRect().top) < window.innerHeight * 0.4), { timeout: 15_000 }).toBe(true);
  /** Each time once he has answered the last one. */
  const say = async (words: string) => {
    await letHimSpeak(page);
    await willHear(page, words);
    await expect(page.locator('#call .caption')).toContainText(words);
  };
  await say('go to your experience');
  await inView('experience');
  await say('next section');
  await inView('skills');
  await say('go to your work');
  await inView('work');
  await say('next section');
  await inView('websites');
  await say('open project number two and scroll down');
  await expect(page).toHaveURL(new RegExp(`project=${projects[1].id}`), { timeout: 20_000 });
  await expect.poll(() => page.evaluate(() => document.querySelector('.layer[data-open=true] .readme')?.scrollTop ?? 0), { timeout: 15_000 }).toBeGreaterThan(40);
});

test('the call follows the visitor into the portfolio, and can be moved, resized and answered again', async ({ page }) => {
  await page.goto('/talk');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.state')).toContainText('Listening');
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page).toHaveURL('/');
  const call = page.locator('#call');
  await expect(call.locator('.state')).toContainText('Listening');

  const size = () => call.evaluate((el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; });
  await page.waitForTimeout(1200); // the window is still on its way to its corner
  await expect(async () => {
    const before = await size();
    await page.waitForTimeout(200);
    expect(await size()).toEqual(before);
  }).toPass();
  const start = await size();
  await page.mouse.move(start.left + 40, start.top + 60);
  await page.mouse.down();
  await page.mouse.move(start.left - 60, start.top - 90, { steps: 4 });
  await page.mouse.up();
  const moved = await size();
  expect(moved.left).toBeCloseTo(start.left - 100, 0);
  expect(moved.top).toBeCloseTo(start.top - 150, 0);
  await page.getByLabel(/^Resize the call window/).press('ArrowRight');
  await page.getByLabel(/^Resize the call window/).press('ArrowDown');
  const grown = await size();
  expect(grown.width).toBeCloseTo(moved.width + 24, 0);
  expect(grown.height).toBeCloseTo(moved.height + 24, 0);

  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await willHear(page, `about this ${Math.random()} film:cafe`);
  await expect.poll(() => said(page)).toContain('cafe.mp4');
  await call.getByRole('button', { name: 'End call' }).click();
  await expect(call).toContainText('Call ended');
  await call.getByRole('button', { name: 'Call again' }).click();
  await expect(call.locator('.state')).toContainText(/Calling|Speaking/);
  await call.getByRole('button', { name: 'End call' }).click();
  await call.getByRole('button', { name: 'Close call window' }).click();
  await expect(call).toHaveCount(0);
  expect((await said(page)).filter((file) => file === 'greeting.mp4')).toHaveLength(1); // he says who he is once
});

test('projects open beside something to try, and the back button closes them', async ({ page, isMobile }) => {
  await page.goto('/');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const sheet = page.locator('.project .panel');
  const tryIt = async () => { if (isMobile) await sheet.getByRole('button', { name: 'Try it' }).click(); };
  await expect(page.getByRole('button', { name: /^Open project/ })).toHaveCount(3);
  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('A café website that moves as you scroll');
  await expect(page).toHaveURL('/?project=betwen-us');
  // A tap while the light is still growing finishes it at once.
  await page.mouse.click(5, 5);
  await expect(page.locator('html')).toHaveAttribute('data-magic', 'done', { timeout: 900 });
  await expect(sheet).toBeVisible();
  await tryIt();
  await page.frameLocator('iframe').getByRole('button').click();
  await expect(page.frameLocator('iframe').getByRole('button')).toHaveText('Tapped');

  await sheet.getByRole('button', { name: 'Next project' }).click();
  await sheet.getByRole('button', { name: 'Run this case' }).click();
  await sheet.getByRole('button', { name: 'Send back' }).click({ timeout: 8000 });
  await expect(sheet.getByText('Draft 2')).toBeVisible();
  await sheet.getByRole('button', { name: 'Approve and send' }).click();
  await expect(sheet.getByText('Sent, after a person approved it.')).toBeVisible();

  await sheet.getByRole('button', { name: 'Next project' }).click();
  await sheet.getByRole('slider').fill('20000');
  await expect(sheet.getByRole('button', { name: 'Order blocked' })).toBeDisabled();
  await sheet.getByRole('slider').fill('5000');
  await sheet.getByRole('button', { name: 'Place order' }).click();
  await expect(sheet.getByLabel('Ledger', { exact: true })).toContainText('Bought $5,000 of US stocks');
  await expect(sheet.getByLabel('Portfolio')).toContainText('$45,000');

  await sheet.getByRole('button', { name: 'Next project' }).click();
  await sheet.getByRole('button', { name: 'Release version 2' }).click();
  await expect(sheet.getByText('Version 2 is live everywhere')).toBeVisible({ timeout: 12_000 });

  await sheet.getByRole('button', { name: 'Next project' }).click();
  await sheet.getByRole('button', { name: 'Submit claim' }).click();
  await expect(sheet.getByText(/Claim returned: request approval first/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Request approval' }).click();
  await sheet.getByRole('button', { name: 'Submit claim' }).click();
  await expect(sheet.getByText('Claim accepted.')).toBeVisible();

  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL('/');
});

test('a shared project link opens it, and asking about it answers over the page', async ({ page }) => {
  await page.goto('/?project=betterment');
  await page.getByRole('button', { name: 'Ask me about this' }).click();
  const popup = page.getByRole('dialog', { name: 'Talk to Dinesh Sarikonda' });
  await expect(popup.locator('.q')).toHaveText('How did you make portfolio lookups 40% faster at Betterment?');
  await expect(popup.locator('.a').last()).toContainText('platforms.');
  await expect(box(page)).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Trade validation/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/');
  await page.getByRole('navigation').getByRole('button', { name: "Let's talk" }).click();
  await expect(popup).toBeVisible();
});

test('resume asks first, then downloads', async ({ page }) => {
  await page.goto('/talk');
  await page.getByRole('link', { name: 'Download resume' }).click();
  const dialog = page.getByRole('dialog', { name: 'Download resume' });
  await dialog.getByRole('button', { name: 'Not now' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('link', { name: 'Download resume' }).click();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('Dinesh-Sarikonda-Resume.pdf');
  await expect(dialog).toHaveCount(0);
});

test('works with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/talk');
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await expect(page.locator('.project .panel')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.project')).toHaveCount(0);
});

test('the public route only forwards the calls it knows', async ({ request }) => {
  expect((await request.get('/api/interviews/..%2Fhealth')).status()).toBe(404);
  expect((await request.post('/api/interviews/anything')).status()).toBe(404);
});

const card = (page: Page) => page.locator('#work .deck li[data-active=true] h3');

test('the projects turn like cards, by arrow, dot, key and drag', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.locator('#work').scrollIntoViewIfNeeded();
  const centred = () => expect.poll(() => page.locator('#work .deck li[data-active=true]').evaluate((li) => {
    const box = li.getBoundingClientRect();
    return Math.abs(box.left + box.width / 2 - document.documentElement.clientWidth / 2);
  })).toBeLessThan(3);
  await expect(card(page)).toContainText('café');
  await page.locator('#work').getByLabel('Next card').click();
  await expect(card(page)).toContainText('AI workflow');
  await centred();
  await page.getByLabel(/^Card 4 of 4/).click();
  await expect(card(page)).toContainText('There is more');
  await centred();
  await expect(page.locator('#work').getByLabel('Next card')).toBeDisabled();
  await page.keyboard.press('ArrowLeft');
  await expect(card(page)).toContainText('Trade validation');
  await centred();
  if (isMobile) return;
  const at = (await page.locator('#work .deck li[data-active=true]').boundingBox())!;
  await page.mouse.move(at.x + 300, at.y + 60);
  await page.mouse.down();
  await page.mouse.move(at.x + 700, at.y + 60, { steps: 8 });
  await page.mouse.up();
  await expect(card(page)).toContainText('AI workflow');
  await centred();
  expect(new URL(page.url()).search).toBe('');
});

test('a skill area opens with its ratings, and the next one follows', async ({ page }) => {
  await page.goto('/');
  const card = page.getByRole('button', { name: /^Frontend/ });
  await card.hover({ force: true }); // the row drifts until the mouse is over it
  await card.click();
  await expect(page).toHaveURL(/see=frontend/);
  const dialog = page.getByRole('dialog', { name: 'Frontend' });
  await expect(dialog.locator('.rating', { hasText: 'Angular' })).toContainText('88 out of 100');
  await expect(dialog).not.toContainText(/Vialto|Betterment/);
  await page.getByRole('dialog').getByLabel('Next').click();
  await expect(page.getByRole('dialog', { name: 'Backend' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page).toHaveURL(/:3000\/$/);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('each degree has its own ceremony, and a certificate its badge', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Master's/ }).click();
  await expect(page.locator('.ceremony')).toHaveAttribute('data-degree', 'masters');
  await page.getByRole('button', { name: 'Throw it again' }).click();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: /^Bachelor's/ }).click();
  await expect(page.locator('.ceremony')).toHaveAttribute('data-degree', 'bachelors');
  await expect(page.getByRole('dialog')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: /AWS Certified/ }).click();
  const badge = page.getByRole('img', { name: 'Amazon Web Services badge' });
  await expect.poll(() => badge.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});

test('asked to show a project working, he opens it and runs it himself', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/talk');
  await box(page).fill('show me the healthcare project working film:show-healthcare');
  await box(page).press('Enter');
  await expect(page).toHaveURL(/project=healthcare/);
  await expect(page.locator('.telling')).toContainText('step 1 of 4');
  await expect(page.getByText('Claim accepted.')).toBeVisible({ timeout: 25_000 });
  await expect(page.locator('.telling')).toHaveCount(0, { timeout: 12_000 });
});

test('touching the model takes it over', async ({ page, isMobile }) => {
  await page.goto('/?project=vialto');
  if (isMobile) await page.getByRole('button', { name: 'Try it' }).click();
  await page.getByRole('button', { name: 'Show me how it works' }).click();
  await expect(page.locator('.telling')).toBeVisible();
  await page.getByRole('button', { name: /Jonas/ }).click();
  await expect(page.locator('.telling')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Jonas/ })).toHaveAttribute('aria-pressed', 'true');
});

test('on a call he follows instructions, and shows the open project working', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/talk');
  await startCall(page);
  await page.getByRole('link', { name: 'View portfolio' }).first().click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await expect(page).toHaveURL(/project=betwen-us/);
  await expect(page.locator('#call')).toContainText(/Betwēn Us/, { timeout: 15_000 }); // he introduces it first
  await willHear(page, 'next project', 'show me how it works film:show-vialto', 'go back');
  await expect(page).toHaveURL(/project=vialto/, { timeout: 20_000 });
  await expect(page.locator('.telling')).toContainText('step 1 of 6', { timeout: 15_000 });
  await expect(page).toHaveURL(/:3000\/$/, { timeout: 20_000 });
  await expect(page.locator('#call .state')).toContainText('Listening');
  expect(await said(page)).toEqual(['greeting.mp4']);
});

test('the home page leads to the talk room, and old links still work', async ({ page }) => {
  await page.goto('/portfolio?project=vialto');
  await expect(page).toHaveURL('/?project=vialto');
  await page.goto('/');
  await expect(page.locator('.companies li')).toHaveCount(4);
  await page.getByRole('link', { name: 'Talk to Dinesh Sarikonda' }).click();
  await expect(page).toHaveURL('/talk');
});

test('the phone button in the header starts a call on the spot', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  await expect(page.locator('#call')).toContainText('Calling...');
  await expect(page.locator('#call .film [data-on]').first()).toHaveAttribute('src', '/films/greeting.mp4');
  await expect(page).toHaveURL('/');
});

test('scrolling over the projects never holds the page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'there is no wheel');
  await page.goto('/');
  await page.locator('#work .deck').evaluate((deck) => deck.scrollIntoView({ block: 'end' }));
  await page.waitForTimeout(300);
  await page.mouse.move(720, 400);
  for (let i = 0; i < 4; i++) {
    const before = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 100);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 90);
  }
  await expect(card(page)).not.toContainText('café'); // and they turned on the way past
});

test('talked over, he stops and answers', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone cannot listen while it plays his voice');
  await page.goto('/talk');
  await page.evaluate(() => { (window as any).interrupt = ['hold on tell me about your team film:team']; });
  await startCall(page);
  await expect(page.locator('.caption')).toContainText('teams of six');
  expect(await said(page)).toEqual(['greeting.mp4', 'team.mp4']);
});

test('his own voice in the microphone does not interrupt him', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone cannot listen while it plays his voice');
  await page.goto('/talk');
  await page.evaluate(() => { (window as any).interrupt = ["hi this is dinesh's a i version", 'dinesh is ai version ask me']; });
  await startCall(page);
  await expect(page.locator('.state')).toContainText('Speaking');
  await page.waitForTimeout(1500);
  await expect(page.locator('.state')).toContainText('Speaking');
  await expect(page.locator('.log .q')).toHaveCount(0);
});

test('asked to go to the work, he offers to explain all of it, and does', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: "Let's talk" }).click();
  await box(page).fill('Go to work');
  await box(page).press('Enter');
  await expect(answers(page).last()).toContainText('Which one shall I walk you through?');
  await expect(page.locator('#work')).toBeInViewport();
  await page.getByRole('navigation').getByRole('button', { name: "Let's talk" }).click();
  await box(page).fill('Explain the entire thing');
  await box(page).press('Enter');
  await expect(page.locator('.telling')).toContainText('1 of 7');
  await expect(page).toHaveURL(/project=vialto/);
  await page.getByRole('button', { name: 'Go on to the next one' }).click();
  await expect(page).toHaveURL(/project=betterment/);
  await page.getByRole('button', { name: 'Stop showing me' }).click();
  await expect(page.locator('.telling')).toHaveCount(0);
});

test('typed instructions press what is on the screen', async ({ page, isMobile }) => {
  await page.goto('/?project=betterment');
  for (const text of ['set the amount to 7000', 'click on place order']) {
    if (isMobile) await page.getByRole('button', { name: 'Read' }).click();
    await page.getByRole('button', { name: 'Ask me about this' }).click();
    await box(page).fill(text);
    await box(page).press('Enter');
    await expect(page.getByRole('dialog', { name: 'Talk to Dinesh Sarikonda' })).toHaveCount(0);
  }
  await expect(page.getByLabel('Ledger', { exact: true })).toContainText('Bought $7,000');
});

test('a company opens what he did there', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Betterment: / }).click();
  await expect(page).toHaveURL(/see=at-betterment/);
  const dialog = page.getByRole('dialog', { name: 'Betterment' });
  await expect(dialog).toContainText('2 of 4');
  await dialog.getByRole('button', { name: 'See the project' }).click();
  await expect(page).toHaveURL('/?project=betterment');
});

test('the call window can be pulled from every side and corner', async ({ page, isMobile }) => {
  test.skip(isMobile, 'done with the mouse');
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  await expect(page.locator('#call .state')).toContainText('Speaking');
  await page.waitForTimeout(300);
  const at = () => page.locator('#call').evaluate((el) => { const { left, top, width, height } = el.getBoundingClientRect(); return [left, top, width, height].map(Math.round); });
  await page.mouse.move(1200, 500); // away from the edges first, to have room on all sides
  await page.mouse.down();
  await page.mouse.move(800, 400, { steps: 3 });
  await page.mouse.up();
  for (const [edge, x, y, change] of [['nw', -30, -20, [-30, -20, 30, 20]], ['n', 0, -20, [0, -20, 0, 20]], ['ne', 30, -20, [0, -20, 30, 20]], ['e', 30, 0, [0, 0, 30, 0]], ['se', 30, 20, [0, 0, 30, 20]], ['s', 0, 20, [0, 0, 0, 20]], ['sw', -30, 20, [-30, 0, 30, 20]], ['w', -30, 0, [-30, 0, 30, 0]]] as const) {
    const before = await at();
    const handle = (await page.locator(`#call .edge.${edge}`).boundingBox())!;
    const [cx, cy] = [handle.x + handle.width / 2, handle.y + handle.height / 2];
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + x, cy + y, { steps: 3 });
    await page.mouse.up();
    const after = await at();
    after.forEach((value, i) => expect(Math.abs(value - before[i] - change[i]), `${edge} ${i}`).toBeLessThanOrEqual(1));
  }
});

test('after the end the page begins again', async ({ page, isMobile }) => {
  test.skip(isMobile, 'there is no wheel');
  await page.goto('/');
  await page.mouse.move(5, 400);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight * 2.6));
  await page.waitForTimeout(200);
  const low = await page.evaluate(() => scrollY);
  for (let i = 0; i < 20 && (await page.evaluate(() => scrollY)) >= low; i++) await page.mouse.wheel(0, 250);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(700);
  await page.keyboard.press('End');
  await expect(page.locator('.end')).toBeInViewport();
  await expect(page.locator('.again')).toBeHidden();
});

test('the robot can be put anywhere, plays when told to, and stops', async ({ page }) => {
  await page.goto('/');
  const robot = page.getByRole('button', { name: /^Robot/ });
  const at = (await robot.boundingBox())!;
  await page.mouse.move(at.x + 20, at.y + 20);
  await page.mouse.down();
  await page.mouse.move(at.x + 170, at.y - 180, { steps: 5 });
  await page.mouse.up();
  const put = (await robot.boundingBox())!;
  expect(put.x).toBeCloseTo(at.x + 150, 0);
  expect(put.y).toBeCloseTo(at.y - 200, 0);
  await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0); // a drag is not a press
  await robot.click();
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(robot).toHaveCount(0);
  await expect(page.locator('.hole')).toBeVisible({ timeout: 4000 });
  await page.getByRole('button', { name: 'Stop the robot' }).click();
  await expect(page.locator('.hole')).toHaveCount(0);
  await expect.poll(async () => (await robot.boundingBox())!.x).toBeCloseTo(put.x, 0);
});

test('a question shows on his face before he answers', async ({ page }) => {
  await page.goto('/talk');
  const ask = async (question: string, act: string) => {
    await box(page).fill(question);
    await box(page).press('Enter');
    await expect(page.locator('.comic')).toHaveAttribute('data-act', act);
    await expect(page.locator('.comic')).toHaveCount(0, { timeout: 5000 });
  };
  await ask('Tell me a joke', 'laugh');
  await ask('What was the hardest bug?', 'sweat');
  await ask('What is the bitcoin price today?', 'shock');
  await box(page).fill('Tell me about yourself film:about');
  await box(page).press('Enter');
  await expect(film(page)).toHaveAttribute('src', '/films/about.mp4');
});

test('left alone on a call, he fools about, then pauses it', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/talk');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.comic')).toBeVisible({ timeout: 9000 });
  const first = await page.locator('.comic').getAttribute('data-act');
  await expect(page.locator('.comic')).toHaveCount(0, { timeout: 7000 });
  await expect(page.locator('.comic')).toBeVisible({ timeout: 9000 });
  expect(first).toBeTruthy();
  await expect(page.locator('.state')).toContainText('Paused', { timeout: 10_000 });
  await willHear(page, `back again ${Math.random()} film:hello`);
  await page.waitForTimeout(600);
  await expect(page.locator('.log .q')).toHaveCount(0); // nothing is heard while it is paused
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect.poll(() => said(page), { timeout: 12_000 }).toContain('hello.mp4');
  expect((await said(page)).filter((file) => file === 'greeting.mp4')).toHaveLength(1); // no second introduction
});

test('a call waits until the visitor has finished the sentence', async ({ page }) => {
  await page.goto('/talk');
  await willHear(page, 'can you tell me about your ... team film:team');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.caption')).toContainText('teams of six', { timeout: 12_000 });
  expect(await said(page)).toEqual(['greeting.mp4', 'team.mp4']);
  await page.getByRole('button', { name: 'End call' }).click();
  await expect(page.locator('.log .q')).toHaveCount(1);
  await expect(page.locator('.log .q')).toContainText('can you tell me about your team');
});

test('the voice runs the whole portfolio, and the call goes on from page to page', async ({ page }) => {
  test.setTimeout(80_000);
  await page.goto('/');
  await page.evaluate(() => { (window as any).samePage = true; });
  await page.getByRole('button', { name: 'Call me now' }).click();
  const call = page.locator('#call');
  await expect(call).toBeVisible();
  const say = async (words: string) => {
    // He answers some orders with a line of his own: the visitor goes on without waiting for the end of it.
    await expect(async () => {
      const jump = call.getByRole('button', { name: 'Jump in' });
      if (await jump.isVisible()) await jump.click({ timeout: 1000 });
      await expect(call.locator('.state')).toContainText('Listening', { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await willHear(page, words);
  };
  const top = () => page.evaluate(() => scrollY);
  await say('scroll down a little');
  await expect.poll(top).toBeGreaterThan(100);
  await say('go to the skills section');
  await expect(page.locator('#skills')).toBeInViewport({ timeout: 10_000 });
  await say('view all the projects');
  await expect(page).toHaveURL('/projects', { timeout: 15_000 });
  await expect(page.locator('.tile')).toHaveCount(4);
  await say('next page');
  await expect(page.locator('.tile').first()).toHaveAttribute('data-project', projects[4].id);
  await expect(page.locator('.buddy')).toBeVisible();
  await say('open the workout app');
  await expect(page).toHaveURL('/projects?project=balam', { timeout: 15_000 });
  await say('show me the screenshots');
  await expect(page.locator('.gallery')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.gallery')).toContainText('2 of 6');
  await say('go back');
  await expect(page.locator('.gallery')).toHaveCount(0);
  await say('play the ad');
  const ad = page.locator('.gallery .ad-film video');
  await expect.poll(() => ad.evaluate((video: HTMLVideoElement) => !video.paused && video.muted)).toBe(true); // he can still hear the visitor
  await say('close it');
  await expect(page.locator('.gallery')).toHaveCount(0);
  await say('okay I saw this project, go to the previous project');
  await expect(page).toHaveURL('/projects?project=nexora', { timeout: 10_000 });
  await say('go back to the portfolio');
  await expect(page).toHaveURL(/:3000\/(#.*)?$/, { timeout: 15_000 });
  await expect(call).toBeVisible();
  expect(await page.evaluate(() => (window as any).samePage)).toBe(true); // never a new tab or a reload
});

test('every project shows its screenshots, small in a row and large', async ({ page, request }) => {
  for (const { id, shots } of projects) {
    expect(shots.length, id).toBeGreaterThanOrEqual(4);
    for (const { src } of shots) expect((await request.head(src)).status(), src).toBe(200);
  }
  await page.goto('/projects');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Page 2' }).click();
  await page.getByRole('button', { name: /^Open project: One place/ }).click();
  const row = page.locator('.shots>ul');
  await page.locator('.shots').getByLabel('Scroll the screenshots on').click();
  await expect.poll(() => row.evaluate((ul) => ul.scrollLeft)).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Enlarge: Every deal on one board' }).click();
  const gallery = page.locator('.gallery');
  await expect(gallery).toContainText('3 of 7');
  await page.keyboard.press('ArrowRight');
  await expect(gallery).toContainText('4 of 7');
  await page.keyboard.press('Escape');
  await expect(gallery).toHaveCount(0);
  await expect(page.locator('.project')).toBeVisible();
});

test('all projects open in the same tab, can be filtered, and lead back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /^View all projects/ }).click();
  await expect(page).toHaveURL('/projects');
  const tiles = page.locator('.tile');
  await expect(tiles).toHaveCount(4);
  const first = await tiles.first().getAttribute('data-project');
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(tiles.first()).not.toHaveAttribute('data-project', first!);
  await page.getByRole('button', { name: 'Page 3' }).click();
  await expect(tiles).toHaveCount((projects.length + websites.length) % 4 || 4);
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
  // Another filter starts at its first page.
  await page.getByRole('button', { name: /^My own/ }).click();
  await expect(tiles).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('link', { name: 'Back to portfolio' }).click();
  await expect(page).toHaveURL(/:3000\/(#work)?$/);
});

test('the sample websites are a group on the page with everything', async ({ page }) => {
  await page.route('https://samples.dineshrevanths.tech/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>A sample</h1>' }));
  await page.goto('/');
  await page.getByRole('link', { name: 'View all websites' }).click();
  await expect(page).toHaveURL('/projects?show=websites');
  await expect(page.getByRole('button', { name: 'Websites', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.tile')).toHaveCount(websites.length);
  await page.getByRole('button', { name: `Open website: ${websites[0].title}` }).click();
  await expect(page).toHaveURL(`/projects?website=${websites[0].id}`);
  await expect(page.getByRole('dialog').getByRole('link', { name: 'I want one like this' })).toBeAttached();
  await page.getByLabel('Close project').click();
  await expect(page.locator('.tile')).toHaveCount(websites.length);
});

test('the billboard shows every project and sample website, three at a time', async ({ page }) => {
  await page.goto('/');
  const sign = page.locator('.billboard:visible');
  await sign.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const seen = new Set<string>();
  await expect.poll(async () => {
    for (const id of await sign.locator('.screen[data-turn=now]').evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.id!))) seen.add(id);
    return seen.size;
  }, { timeout: 20_000, intervals: [500] }).toBe(projects.length + websites.length);
});

test('his own apps run inside the page, and he can show them', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await page.goto('/projects?project=nexora');
  if (isMobile) await page.getByRole('button', { name: 'Try it', exact: true }).click();
  await expect(page.frameLocator('iframe[data-app]').getByText('Sales Overview').first()).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Show me how it works' }).click();
  await expect(page.locator('.telling')).toContainText('step 1 of', { timeout: 15_000 });
  await expect(page.frameLocator('iframe[data-app]').getByText('Deal Pipeline').first()).toBeVisible({ timeout: 30_000 });
});

test('the billboard turns by itself and by its dots, and every banner leads somewhere', async ({ page, isMobile }) => {
  test.setTimeout(70_000);
  await page.goto('/');
  // Beside his introduction on a computer, just before the end on a phone.
  await expect(page.locator('.hero .billboard')).toBeVisible({ visible: !isMobile });
  if (isMobile) expect(await page.evaluate(() => document.querySelector('.low')!.nextElementSibling!.id)).toBe('contact');
  const sign = page.locator('.billboard:visible');
  const banner = sign.locator('.banner[data-on=true]');
  /** Without the glide, so that what is pressed stands still. */
  const settle = () => sign.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await settle();
  await expect(banner).toContainText('Seven projects');
  await expect(banner).toContainText('70% less manual work', { timeout: 20_000 });
  for (const [name, address] of [['Certified on three clouds', /see=azure/], ['5+ years, four teams', /:3000\/(#experience)?$/], ['Zero downtime', /project=state-of-ny/], ['Seven projects, all here to try', /\/projects$/]] as const) {
    await settle();
    await page.getByRole('group', { name: 'Banners' }).getByRole('button', { name }).click();
    await expect(banner).toContainText(name);
    await banner.click();
    await expect(page).toHaveURL(address);
    if (name.startsWith('5+')) await expect(page.locator('#experience')).toBeInViewport();
    if (!name.startsWith('Seven')) await page.goto('/');
  }
});

test('the picture beside his name says once that it can be pressed', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Tap my picture and talk to me')).toBeVisible();
  await expect(page.getByText('Tap my picture and talk to me')).toHaveCount(0, { timeout: 14_000 });
  await page.reload();
  await page.waitForTimeout(2500);
  await expect(page.getByText('Tap my picture and talk to me')).toHaveCount(0);
  await page.getByRole('link', { name: 'Talk to Dinesh Sarikonda' }).click();
  await expect(page).toHaveURL('/talk');
});

test('a project with an ad plays it first, silently in the row and aloud when opened', async ({ page, request }) => {
  const withAd = projects.filter((project) => project.ad);
  expect(withAd.map(({ id }) => id).sort()).toEqual(['balam', 'betwen-us', 'nexora']);
  for (const { ad } of withAd) for (const file of [ad!.film, ad!.src]) expect((await request.head(file)).status(), file).toBe(200);
  await page.goto('/projects?project=betwen-us');
  const preview = page.locator('.shots>ul .ad-film video');
  await preview.scrollIntoViewIfNeeded();
  await expect.poll(() => preview.evaluate((video: HTMLVideoElement) => !video.paused && video.muted)).toBe(true);
  await page.getByRole('button', { name: /^Watch the ad/ }).click();
  const film = page.locator('.gallery .ad-film video');
  await expect.poll(() => film.evaluate((video: HTMLVideoElement) => !video.paused && !video.muted)).toBe(true);
  await page.getByLabel('Next screenshot').click();
  await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.paused)).toBe(true);
});

test('on a call the visitor steers by voice: glide, stop, a project by its nickname, and the walk through it', async ({ page }) => {
  test.setTimeout(90_000);
  await page.route('**/api/interviews/speech/**', (route) => route.fulfill({ status: 204 }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  const call = page.locator('#call');
  const say = async (words: string) => {
    await expect(async () => {
      const jump = call.getByRole('button', { name: 'Jump in' });
      if (await jump.isVisible()) await jump.click({ timeout: 1000 });
      await expect(call.locator('.state')).toContainText('Listening', { timeout: 1000 });
    }).toPass({ timeout: 25_000 });
    await willHear(page, words);
  };
  const top = () => page.evaluate(() => scrollY);
  await say('oh okay, scroll down');
  await expect.poll(top).toBeGreaterThan(60);
  await willHear(page, 'oh wait, please wait here');
  await page.waitForTimeout(2200);
  const stopped = await top();
  await page.waitForTimeout(700);
  expect(Math.abs((await top()) - stopped)).toBeLessThan(2);
  await say('scroll up');
  await expect.poll(top).toBeLessThan(stopped - 40);

  await say('right now I want to view one of the project, the cafe project');
  await expect(page).toHaveURL(/project=betwen-us/, { timeout: 15_000 });
  await expect(call).toContainText(/walk you through|walk-through|take you through|show you around|whole tour/, { timeout: 15_000 });
  await say('walk me through the entire project');
  const read = page.locator('.project .readme');
  await expect.poll(() => read.evaluate((element) => element.scrollTop), { timeout: 45_000 }).toBeGreaterThan(200);
  await say('okay, I want to see the fitness project');
  await expect(page).toHaveURL(/project=balam/, { timeout: 15_000 });
  await expect(page.getByRole('dialog', { name: /Home workouts/ })).toBeVisible();
  await expect(call).toContainText('Balam', { timeout: 15_000 });
});

test('a project opened by hand during a call is introduced too', async ({ page }) => {
  await page.route('**/api/interviews/speech/**', (route) => route.fulfill({ status: 204 }));
  await page.goto('/projects');
  await page.getByRole('button', { name: 'Call me now' }).click();
  await expect(page.locator('#call .state')).toContainText('Speaking', { timeout: 15_000 });
  await page.locator('.tile button, .tile a').first().click();
  await expect(page).toHaveURL(/project=/);
  await expect(page.locator('#call')).toContainText(/question|ask/, { timeout: 30_000 });
});

test('when the visitor goes on talking while he thinks, he drops his answer and hears them out', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone listens or plays, not both');
  const asked: string[] = [];
  await page.route('**/api/interviews/speech/**', (route) => route.fulfill({ status: 204 }));
  await page.route('**/api/interviews/*/questions', async (route) => {
    const { text } = route.request().postDataJSON();
    asked.push(text);
    await new Promise((done) => setTimeout(done, 3000));
    await route.fulfill({ contentType: 'application/x-ndjson', body: `{"type":"delta","text":"Answer to: ${text}"}\n{"type":"done","source":"ai"}\n` }).catch(() => undefined);
  });
  await page.goto('/talk');
  await willHear(page, 'I was wondering about your last job .... and who you worked with there');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.caption')).toContainText('Answer to: I was wondering about your last job and who you worked with there', { timeout: 25_000 });
  expect(asked).toEqual(['I was wondering about your last job', 'I was wondering about your last job and who you worked with there']);
  await page.getByRole('button', { name: 'End call' }).click();
  await expect(page.locator('.log .q')).toHaveCount(1);
});

test('the visitor sets how loud he is, pauses him in the middle of a word, and calls again', async ({ page }) => {
  await page.goto('/talk');
  await startCall(page);
  await expect(page.locator('.state')).toContainText('Speaking');
  const his = () => film(page).evaluate((video: HTMLVideoElement) => ({ at: video.currentTime, paused: video.paused, volume: video.volume }));
  await page.getByRole('button', { name: 'Volume' }).click();
  await page.getByLabel('Volume').and(page.getByRole('slider')).fill('40');
  expect((await his()).volume).toBeCloseTo(0.4);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('slider')).toHaveCount(0);

  await page.getByRole('button', { name: 'Pause the call' }).click();
  await expect(page.locator('.state')).toContainText('Paused');
  const stopped = await his();
  expect(stopped.paused).toBe(true);
  await page.waitForTimeout(700);
  expect((await his()).at).toBeCloseTo(stopped.at, 1);
  await page.getByRole('button', { name: 'Carry on' }).click();
  await expect(page.locator('.state')).toContainText('Speaking');
  await expect.poll(async () => (await his()).at).toBeGreaterThan(stopped.at);
  expect([...new Set(await said(page))]).toEqual(['greeting.mp4']); // the same film, going on

  await willHear(page, 'speak up', 'pause the call');
  await skipGreeting(page);
  await expect(page.locator('.state')).toContainText('Paused', { timeout: 15_000 });
  expect(await page.evaluate(() => localStorage.getItem('volume'))).toBe('0.7');
  await page.getByRole('button', { name: 'End call' }).click();
  await page.getByRole('button', { name: 'Call again' }).click();
  await expect(page.locator('.state')).toContainText(/Speaking|Listening/, { timeout: 12_000 });
});

test('the hologram of him takes the words of the banner beside it', async ({ page, isMobile }) => {
  await page.goto('/');
  const cloud = page.locator('.holo').first();
  // A page wider than the screen makes a phone zoom out, and taps land beside what they aim at.
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expect(cloud).toHaveAttribute('data-shape', 'projects');
  if (isMobile) return void (await expect(cloud).toHaveAttribute('data-shape', 'results', { timeout: 10_000 })); // it keeps its own time
  await page.getByRole('button', { name: 'Zero downtime' }).first().click();
  await expect(cloud).toHaveAttribute('data-shape', 'uptime');
  await expect(cloud).toContainText('Releases with zero downtime');
  await cloud.click();
  await expect(page.locator('.hero .banner[data-on=true]')).toContainText('Certified on three clouds');
  await expect(cloud).toHaveAttribute('data-shape', 'certificates');
});

test('the hologram answers the mouse, a finger and the scrolling, and a drag is not a tap', async ({ page, isMobile }) => {
  await page.goto('/');
  const holo = page.locator('.holo').first();
  await holo.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  /** How much of the middle of it is drawn upon: nothing until his picture is there. */
  const drawn = () => holo.locator('canvas').evaluate((element) => {
    const { width, height } = element as HTMLCanvasElement;
    const { data } = (element as HTMLCanvasElement).getContext('2d')!.getImageData(width * 0.3, height * 0.2, width * 0.4, height * 0.6);
    return data.filter((value, i) => i % 4 === 3 && value > 180).length;
  });
  await expect.poll(drawn).toBeGreaterThan(1000);
  const shape = await holo.getAttribute('data-shape');
  if (!isMobile) {
    const box = (await holo.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(await holo.getAttribute('data-shape')).toBe(shape); // a drag only turns it
    await page.mouse.wheel(0, 200);
  } else {
    await holo.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      const finger = new Touch({ identifier: 1, target: element, clientX: x + width / 3, clientY: y + height / 2 });
      element.dispatchEvent(new TouchEvent('touchmove', { touches: [finger], bubbles: true }));
      element.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true }));
    });
    await page.evaluate(() => scrollBy(0, 80));
  }
  await expect.poll(drawn).toBeGreaterThan(1000);
});

test('going to another page plays the dial, and it is gone when the page is there', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const w = window as any;
    new MutationObserver(() => { if (document.querySelector('.travel')) w.dial = true; }).observe(document.body, { childList: true });
  });
  await page.getByRole('link', { name: /^View all projects/ }).click();
  await expect(page).toHaveURL('/projects');
  await expect(page.locator('.travel')).toHaveCount(0);
  await expect(page.locator('.tile').first()).toBeVisible();
  expect(await page.evaluate(() => (window as any).dial)).toBe(true);

  // Not for somebody who asked for less motion.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { (window as any).dial = false; });
  await page.getByRole('link', { name: 'Back to portfolio' }).click();
  await expect(page).toHaveURL(/:3000\/(#work)?$/);
  expect(await page.evaluate(() => (window as any).dial)).toBe(false);
});

test('every way to reach him has its mark', async ({ page }) => {
  await page.goto('/');
  const ways = page.locator('.reach a');
  await expect(ways).toHaveCount(6);
  for (const [i, address] of ['mailto:', 'linkedin.com/in/rdinesh89', 'x.com/rdinesh89', 'github.com/dineshs7207-glitch', 'youtube.com/@rdinesh89', 'instagram.com/rdinesh_89'].entries()) {
    await expect(ways.nth(i)).toHaveAttribute('href', new RegExp(address));
    await expect(ways.nth(i).locator('svg')).toBeVisible();
  }
});

/** YouTube is not reached in the tests: its player is a plain page, and its pictures are missing. */
const noTube = (page: Page) => Promise.all([
  page.route(/youtube(-nocookie)?\.com/, (route) => route.fulfill({ contentType: 'text/html', body: 'the player' })),
  page.route('**/_next/image?url=https*', (route) => route.fulfill({ status: 404 })),
]);
const channelRead = async (page: Page) => expect(async () => {
  await page.goto('/videos');
  await expect(page.locator('.tube-tabs')).toContainText('10', { timeout: 1000 });
}).toPass();

test('a sample website opens like a project, and a client can ask for one like it', async ({ page, request, isMobile }) => {
  await page.route('https://samples.dineshrevanths.tech/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>A sample</h1>' }));
  const [first] = websites;
  await page.goto('/');
  await page.locator('#websites').getByRole('button', { name: `Open website: ${first.title}` }).click();
  await expect(page).toHaveURL(`/?website=${first.id}`);
  const sheet = page.getByRole('dialog', { name: first.title });
  await expect(sheet.getByRole('link', { name: 'I want one like this' })).toHaveAttribute('href', /^mailto:.+subject=I%20want%20a%20website%20like/);
  if (isMobile) await sheet.getByRole('button', { name: 'Try it' }).click();
  await expect(sheet.frameLocator('iframe').getByRole('heading', { name: 'A sample' })).toBeVisible();
  await page.getByLabel('Close project').click();
  await expect(page).toHaveURL('/');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  for (const { shots, try: it } of websites) for (const src of [...shots.map((shot) => shot.src), ...('image' in it ? [it.image] : [])]) expect((await request.get(src)).status(), src).toBe(200);
});

test('his videos and shorts come from his channel, in pages, and play without leaving the site', async ({ page }) => {
  await noTube(page);
  await page.goto('/');
  await page.getByRole('link', { name: /^View all videos/ }).click();
  await expect(page).toHaveURL('/videos');
  await channelRead(page);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const clips = page.locator('.clip');
  await expect(clips).toHaveCount(4);
  await expect(clips.first()).toContainText('Video 1 & more');
  await expect(clips.first()).toContainText('1.2K views');
  await page.getByRole('button', { name: 'Page 3' }).click();
  await expect(clips).toHaveCount(2);
  await page.getByRole('button', { name: 'Shorts', exact: true }).click();
  await expect(clips.first()).toContainText('Short');

  await page.getByRole('button', { name: 'Videos', exact: true }).click();
  await page.getByRole('button', { name: 'Play: Video 1 & more' }).click();
  await expect(page).toHaveURL('/videos?video=video000001');
  const player = page.locator('.watch iframe');
  await expect(player).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/video000001\?autoplay=1/);
  await expect(player).not.toHaveAttribute('src', /mute/);
  await page.getByLabel('Next video').click();
  await expect(player).toHaveAttribute('src', /video000002/);
  await page.locator('.watch aside').getByRole('button', { name: 'Play: Short 1 & more' }).click();
  await expect(page.locator('.watch .screen')).toHaveAttribute('data-short', 'true');
  await page.getByLabel('Close video').click();
  await expect(page.locator('.watch')).toHaveCount(0);
  await expect(player).toHaveCount(0); // it is silent again
  await expect(page).toHaveURL('/videos');
});

test('the way to his channel fills the screen, and opens it in a new tab', async ({ page, context }) => {
  await noTube(page);
  await context.route(/youtube\.com/, (route) => route.fulfill({ contentType: 'text/html', body: 'his channel' }));
  await page.goto('/videos');
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Visit my channel' }).click();
  await expect(page.locator('.to-tube')).toBeAttached();
  expect((await opened).url()).toBe('https://www.youtube.com/@rdinesh89');
  await expect(page.locator('.to-tube')).toHaveCount(0);
  await expect(page).toHaveURL('/videos');
});

test('his business card tumbles in, and can be thrown, turned over, and used with the keyboard', async ({ page, isMobile }) => {
  await page.goto('/');
  const card = page.locator('.biz');
  // Pictures above it are still arriving, and move it.
  await expect(async () => {
    await card.evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    expect(await card.getAttribute('data-seen', { timeout: 500 })).toBe('');
  }).toPass();
  const turn = () => card.locator('.biz-body').evaluate((element) => (element as HTMLElement).style.transform);
  const still = () => expect(async () => {
    const before = await turn();
    await page.waitForTimeout(250);
    expect(await turn()).toBe(before);
  }).toPass();
  await still();
  await expect(card).toHaveAttribute('data-side', 'front');
  await card.press('Enter');
  await still();
  await expect(card).toHaveAttribute('data-side', 'back');
  if (!isMobile) {
    const box = (await card.boundingBox())!;
    const before = await turn();
    await page.mouse.move(box.x + 60, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(box.x + 260, box.y + 110, { steps: 6 });
    await page.mouse.up();
    expect(await turn()).not.toBe(before);
    await page.mouse.move(5, 5);
    await still();
  }
  await expect(page.locator('.scan')).toHaveAttribute('href', 'https://www.linkedin.com/in/rdinesh89');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test('on a call he shows his videos, plays one without its sound, and finds the way to his channel', async ({ page, isMobile }) => {
  test.skip(isMobile, 'said the same way on both');
  test.setTimeout(120_000);
  await noTube(page);
  await fakeSpeech(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  const call = page.locator('#call');
  const say = async (words: string) => {
    await expect(async () => {
      const jump = call.getByRole('button', { name: 'Jump in' });
      if (await jump.isVisible()) await jump.click({ timeout: 1000 });
      await expect(call.locator('.state')).toContainText('Listening', { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await willHear(page, words);
  };
  await say('show me your youtube videos');
  await expect(page).toHaveURL('/videos', { timeout: 15_000 });
  await say('play the latest video');
  await expect(page.locator('.watch iframe')).toHaveAttribute('src', /mute=1/, { timeout: 15_000 });
  await say('next video');
  await expect(page).toHaveURL(/video=(video000002|zH_)/, { timeout: 10_000 });
  await say('close it');
  await expect(page.locator('.watch')).toHaveCount(0);
  await say('open your youtube channel');
  await expect(page.locator('main .tube-btn:not(.red)')).toHaveAttribute('data-look-here', '', { timeout: 10_000 });
  await say('go back to the portfolio');
  await expect(page).toHaveURL(/:3000\/(#.*)?$/, { timeout: 15_000 });
  await expect(call).toBeVisible();
});

test('the portfolio is also a city, where every building opens its own page', async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  await page.getByRole('link', { name: 'See my portfolio as a city' }).click();
  await expect(page).toHaveURL('/city');
  const town = page.locator('.town');
  await expect(town).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  const guide = page.getByRole('complementary', { name: 'Map of the city' });
  const whole = async () => guide.getByRole('button', { name: isMobile ? /^All places/ : 'See the whole city' }).click();

  await guide.getByRole('button', { name: /^Projects/ }).click();
  await expect(guide.getByRole('heading', { name: 'Projects' })).toBeVisible();
  await expect(guide.locator('.stops li:not(.all)')).toHaveCount(projects.length);
  const { id, company } = projects[0];
  await guide.getByRole('button', { name: new RegExp(`^${company.split(/[,(]/)[0].trim()}`) }).click();
  await expect(page).toHaveURL(`/city?project=${id}`);
  await page.getByLabel('Close project').click();
  await expect(page).toHaveURL('/city#projects'); // back in the block it came from
  await expect(town).toHaveAttribute('data-state', 'ready');

  await whole();
  await guide.getByRole('button', { name: /^Experience/ }).click();
  await guide.getByRole('button', { name: /^Vialto Partners/ }).click();
  await expect(page).toHaveURL('/city?see=at-vialto');
  await expect(page.getByRole('dialog')).toContainText('Vialto Partners');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/city#experience');

  await whole();
  await guide.getByRole('button', { name: /^Links and social/ }).click();
  for (const [name, href] of [[/^LinkedIn/, person.linkedin], [/^GitHub/, person.github], [/^Instagram/, person.instagram], [/^YouTube/, person.youtube]] as const) {
    await expect(guide.getByRole('link', { name })).toHaveAttribute('href', href);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Back to portfolio' }).click();
  await expect(page).toHaveURL(/:3000\/$/);
});

test('tapping a building in the city goes into it', async ({ page }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no flights, so nothing moves under the finger
  await page.goto('/city#projects');
  await expect(page.locator('.town')).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  const label = page.locator('.signs [data-pin="nexora"]');
  await expect(label).toHaveAttribute('data-shown', 'true');
  await expect(label).toBeVisible();
  const box = (await label.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height + 45);
  await expect(page).toHaveURL('/city?project=nexora');
});

test('without 3D the list of the city still leads everywhere', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (get as (...all: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof get;
  });
  await page.goto('/city');
  await expect(page.locator('.town')).toHaveAttribute('data-state', 'none');
  const guide = page.getByRole('complementary', { name: 'Map of the city' });
  await guide.getByRole('button', { name: /^Skills/ }).click();
  await guide.getByRole('button', { name: /^Frontend/ }).click();
  await expect(page).toHaveURL('/city?see=frontend');
  await expect(page.getByRole('dialog')).toContainText('Frontend');
});

test('on a call he shows the city, flies to a part of it and finds the way back', async ({ page, isMobile }) => {
  test.skip(isMobile, 'said the same way on both');
  test.setTimeout(120_000);
  await fakeSpeech(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Call me now' }).click();
  const call = page.locator('#call');
  const say = async (words: string) => {
    await expect(async () => {
      const jump = call.getByRole('button', { name: 'Jump in' });
      if (await jump.isVisible()) await jump.click({ timeout: 1000 });
      await expect(call.locator('.state')).toContainText('Listening', { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await willHear(page, words);
  };
  await say('show me the city');
  await expect(page).toHaveURL('/city', { timeout: 15_000 });
  await expect(page.locator('.town')).toHaveAttribute('data-state', 'ready', { timeout: 40_000 });
  await say('show me your experience');
  await expect(page).toHaveURL('/city#experience', { timeout: 15_000 });
  await say('go back to the portfolio');
  await expect(page).toHaveURL(/:3000\/(#.*)?$/, { timeout: 15_000 });
  await expect(call).toBeVisible();
});
