import { expect, test, type Page } from '@playwright/test';

/** Stand-ins for the browser's speech features, which need a real microphone and speaker. `hear` is what the visitor says next. */
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.said = [];
    w.hear = [];
    let queue: any[] = [];
    const next = () => {
      const u = queue[0];
      if (!u) return;
      u.onstart?.();
      setTimeout(() => { if (queue[0] === u) { queue.shift(); u.onend?.(); next(); } }, w.sentenceMs ?? 200);
    };
    const synth = { getVoices: () => [], cancel: () => { queue = []; }, speak: (u: any) => { if (!u.text) return; w.said.push(u.text); if (queue.push(u) === 1) next(); } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    w.SpeechSynthesisUtterance = class { constructor(public text: string) {} };
    w.SpeechRecognition = class {
      onresult: any; onend: any; continuous = false; on = false;
      start() {
        this.on = true;
        const words = w.hear.shift();
        const step = (ms: number, run: () => void) => setTimeout(() => this.on && run(), ms);
        if (words) {
          step(80, () => this.onresult?.({ results: [[{ transcript: words.slice(0, 6) }]] }));
          step(200, () => this.onresult?.({ results: [[{ transcript: words }]] }));
        }
        if (!this.continuous) step(words ? 350 : 1000, () => { this.on = false; this.onend?.(); });
      }
      abort() { this.on = false; this.onend?.(); }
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
  await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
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
  await page.goto('/');
  await willHear(page, `first ${Math.random()}`, '', 'second');
  await startCall(page);
  await expect(film(page)).toHaveAttribute('src', '/films/greeting-1.mp4');
  expect(await film(page).evaluate((video: HTMLVideoElement) => video.muted)).toBe(false);
  await expect(page.locator('.caption')).toContainText("Hi, this is Dinesh's AI version.");
  await skipGreeting(page);
  await expect.poll(() => said(page), { timeout: 12_000 }).toEqual([
    'Turn 1.', 'I build finance platforms.', 'Turn 2.', 'I build finance platforms.',
  ]);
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

test('the visitor can jump in while the answer is being spoken', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => { (window as any).sentenceMs = 20_000; });
  await willHear(page, `jumped ${Math.random()}`);
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.caption')).toContainText('jumped');
  await expect(page.locator('.caption')).toContainText('Turn 1.');
  await willHear(page, 'and again');
  await page.getByRole('button', { name: 'Jump in' }).click();
  await expect(page.locator('.caption')).toContainText('and again');
});

test('he answers on film: silent for a typed question, with his voice on a call', async ({ page }) => {
  await page.goto('/');
  await expect(film(page)).toHaveAttribute('src', '/films/idle-1.mp4');
  await box(page).fill('Tell me about yourself');
  await box(page).press('Enter');
  await expect(film(page)).toHaveAttribute('src', '/films/about-1.mp4');
  const muted = () => film(page).evaluate((video: HTMLVideoElement) => video.muted);
  expect(await muted()).toBe(true);
  await page.getByRole('button', { name: 'Hear me say it' }).click();
  expect(await muted()).toBe(false);

  await willHear(page, 'tell me about yourself');
  await startCall(page);
  await skipGreeting(page);
  await expect(film(page)).toHaveAttribute('src', '/films/about-1.mp4');
  await expect(page.locator('.caption')).toContainText("I'm a full-stack engineer");
  // He carries on in the small window while the page changes, then goes back to listening.
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page.locator('#call .film [data-on]').first()).toHaveAttribute('src', '/films/about-1.mp4');
  expect(await muted()).toBe(false);
  await expect(page.locator('#call .state')).toContainText('Listening', { timeout: 15_000 });
  await expect(film(page)).toHaveAttribute('src', '/films/idle-1.mp4');
  expect(await said(page)).toEqual([]);
});

test('a blocked microphone ends the call with a reason', async ({ page }) => {
  await page.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await page.goto('/');
  await page.getByLabel("Call Dinesh's AI").click();
  await expect(page.locator('.note')).toContainText('microphone is blocked');
  await expect(box(page)).toBeVisible();
});

test('the call follows the visitor into the portfolio, and can be moved, resized and answered again', async ({ page }) => {
  await page.goto('/');
  await startCall(page);
  await skipGreeting(page);
  await expect(page.locator('.state')).toContainText('Listening');
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page).toHaveURL('/portfolio');
  const call = page.locator('#call');
  await expect(page.locator('#wash')).toBeHidden();
  await expect(call.locator('.state')).toContainText('Listening');

  const size = () => call.evaluate((el) => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; });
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
  await willHear(page, `about this ${Math.random()}`);
  await expect.poll(() => said(page)).toContain('Turn 1.');
  await call.getByRole('button', { name: 'End call' }).click();
  await expect(call).toContainText('Call ended');
  await call.getByRole('button', { name: 'Call again' }).click();
  await expect(call.locator('.state')).toContainText(/Calling|Speaking/);
  await call.getByRole('button', { name: 'End call' }).click();
  await call.getByRole('button', { name: 'Close call window' }).click();
  await expect(call).toHaveCount(0);
});

test('projects open beside something to try, and the back button closes them', async ({ page }) => {
  await page.goto('/portfolio');
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  const sheet = page.locator('.project .panel');
  const tryIt = async () => { const tab = sheet.getByRole('button', { name: 'Try it' }); if (await tab.isVisible()) await tab.click(); };
  await expect(page.getByRole('button', { name: /^Open project/ })).toHaveCount(5);
  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await expect(sheet.getByRole('heading', { level: 2 })).toHaveText('A café website that moves as you scroll');
  await expect(page).toHaveURL('/portfolio?project=betwen-us');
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
  await expect(sheet.getByLabel('Ledger')).toContainText('Bought $5,000 of US stocks');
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
  await expect(page).toHaveURL('/portfolio');
});

test('a shared project link opens it, and asking about it answers over the page', async ({ page }) => {
  await page.goto('/portfolio?project=betterment');
  await page.getByRole('button', { name: 'Ask me about this' }).click();
  const popup = page.getByRole('dialog', { name: 'Talk to Dinesh Sarikonda' });
  await expect(popup.locator('.q')).toHaveText('How did you make portfolio lookups 40% faster at Betterment?');
  await expect(popup.locator('.a').last()).toContainText('platforms.');
  await expect(box(page)).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(popup).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: /Trade validation/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/portfolio');
  await page.getByRole('button', { name: 'Ask me anything' }).click();
  await expect(popup).toBeVisible();
});

test('resume asks first, then downloads', async ({ page }) => {
  await page.goto('/');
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
  await page.goto('/');
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page).toHaveURL('/portfolio');
  await page.getByRole('button', { name: /^Open project/ }).first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.project')).toHaveCount(0);
});

test('the public route only forwards the calls it knows', async ({ request }) => {
  expect((await request.get('/api/interviews/..%2Fhealth')).status()).toBe(404);
  expect((await request.post('/api/interviews/anything')).status()).toBe(404);
});
