import { expect, test, type Page } from '@playwright/test';

/** Stand-ins for the browser's speech features, which need a real microphone and speaker. */
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    const w = window as any;
    w.said = [];
    const synth = { pending: false, getVoices: () => [], cancel: () => {}, speak: (u: any) => { w.said.push(u.text); u.onstart?.(); setTimeout(() => u.onend?.(), 1500); } };
    Object.defineProperty(window, 'speechSynthesis', { value: synth });
    w.SpeechSynthesisUtterance = class { constructor(public text: string) {} };
    w.SpeechRecognition = class {
      onresult: any; onend: any;
      start() {
        setTimeout(() => this.onresult?.({ results: [[{ transcript: 'what is your' }]] }), 100);
        setTimeout(() => this.onresult?.({ results: [[{ transcript: 'what is your stack' }]] }), 400);
        setTimeout(() => this.onend?.(), 700);
      }
      stop() { this.onend?.(); }
      abort() {}
    };
  });
}

const answers = (page: Page) => page.locator('#log .a');

test.beforeEach(async ({ page }) => {
  await fakeSpeech(page);
  page.on('pageerror', (error) => { throw error; });
});

test('answers a typed question in text and out loud, and remembers it after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your question').fill(`Typed ${Math.random()}`);
  await page.getByLabel('Your question').press('Enter');
  await expect(answers(page).last()).toHaveText('Turn 1. I build finance platforms.');
  await expect(page.locator('#state')).toHaveText('Speaking');
  // The last sentence is spoken once the answer is complete, just after its text appears.
  await expect.poll(() => page.evaluate(() => (window as any).said)).toEqual(['Turn 1.', 'I build finance platforms.']);
  await page.reload();
  await expect(answers(page).last()).toHaveText('Turn 1. I build finance platforms.');
  await page.getByLabel('Your question').fill('And another');
  await page.getByLabel('Send question').click();
  await expect(answers(page).last()).toHaveText('Turn 2. I build finance platforms.');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.locator('#log p')).toHaveCount(1);
});

test('answers a spoken question when the visitor pauses', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Ask with your microphone').click();
  await expect(page.locator('#state')).toHaveText('Listening');
  await expect(page.locator('#log .q')).toHaveText('what is your stack');
  await expect(answers(page).last()).toContainText('finance platforms.');
});

test('a new question interrupts the answer in progress', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Your question').fill(`Answer slowly ${Math.random()}`);
  await page.getByLabel('Your question').press('Enter');
  await expect(answers(page).last()).toContainText('Turn 1.');
  await page.getByLabel('Your question').fill('Second');
  await page.getByLabel('Your question').press('Enter');
  await expect(answers(page).last()).toHaveText('Turn 2. I build finance platforms.');
  await page.waitForTimeout(3500);
  await expect(answers(page).nth(1)).not.toContainText('platforms');
});

test('voice off keeps answers silent', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Spoken answers').click();
  await page.getByLabel('Your question').fill(`Quiet ${Math.random()}`);
  await page.getByLabel('Your question').press('Enter');
  await expect(answers(page).last()).toContainText('platforms.');
  expect(await page.evaluate(() => (window as any).said)).toEqual([]);
});

test('portfolio opens from the room, and a project question goes back to it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'View portfolio' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I build finance platforms');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('link', { name: 'Ask me about this' }).nth(1).click();
  await expect(page.locator('#log .q')).toHaveText('How did you make portfolio lookups 40% faster at Betterment?');
  await expect(answers(page).last()).toContainText('platforms.');
  await expect(page).toHaveURL('/');
});

test('resume downloads', async ({ page }) => {
  await page.goto('/');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download resume' }).click();
  expect((await download).suggestedFilename()).toBe('Dinesh-Sarikonda-Resume.pdf');
});

test('the public route only forwards interview calls', async ({ request }) => {
  expect((await request.get('/api/interviews/..%2Fhealth')).status()).toBe(404);
  expect((await request.post('/api/interviews/anything')).status()).toBe(404);
});
