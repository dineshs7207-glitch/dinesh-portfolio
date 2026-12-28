import { expect, test, type Browser, type Page } from '@playwright/test';
import { originalOf } from '@portfolio/profile';
import { readFileSync } from 'node:fs';

const PASSCODE = 'correct horse 42';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const setupCode = () => /setup code: (\S+)/.exec(readFileSync('e2e/.log/api.log', 'utf8'))![1];
/** Robots aren't counted, and the test browser says that it is one. */
const PERSON = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';

/** One owner, one browser and one site that changes, so these run one after the other. */
test.describe.configure({ mode: 'serial' });
let owner: Page;
const faults: string[] = [];

async function visitor(browser: Browser, address: string) {
  const context = await browser.newContext({ userAgent: PERSON, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(address);
  return page;
}
const save = async () => {
  await owner.getByRole('button', { name: 'Put it live' }).click();
  await expect(owner.getByText('It is live.')).toBeVisible();
};

test.beforeAll(async ({ browser }) => {
  owner = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  owner.on('pageerror', (error) => faults.push(error.message));
  owner.on('console', (message) => message.type() === 'error' && !/Failed to load resource/.test(message.text()) && faults.push(message.text()));
});
test.afterAll(async () => {
  await owner.close();
  expect(faults).toEqual([]);
});

test('nobody gets in without signing in', async ({ page, request }) => {
  await page.goto('/admin/visitors');
  await expect(page).toHaveURL('/adminlogin');
  expect((await request.get('/api/admin/content')).status()).toBe(401);
  // Another website can't press the owner's buttons, and a call without an origin can't either.
  expect((await request.post('/api/admin/sign-in', { data: { passcode: 'x' }, headers: { origin: 'https://evil.example' } })).status()).toBe(403);
  expect((await request.post('/api/admin/sign-in', { data: { passcode: 'x' } })).status()).toBe(403);
  const login = await request.get('/adminlogin');
  expect(login.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(login.headers()['x-robots-tag']).toContain('noindex');
});

test('the owner sets a passcode with the code from the server log', async () => {
  await owner.goto('/adminlogin');
  await owner.getByLabel('Setup code').fill('AAAA-AAAA-AAAA');
  await owner.getByLabel('Choose a passcode').fill(PASSCODE);
  await owner.getByLabel('The same passcode again').fill('something else');
  await owner.getByRole('button', { name: 'Set it up' }).click();
  await expect(owner.getByText('The two passcodes are not the same.')).toBeVisible();
  await owner.getByLabel('The same passcode again').fill(PASSCODE);
  await owner.getByRole('button', { name: 'Set it up' }).click();
  await expect(owner.getByText('That setup code is not right.')).toBeVisible();
  await owner.getByLabel('Setup code').fill(setupCode());
  await owner.getByRole('button', { name: 'Set it up' }).click();
  await expect(owner.getByText('Hello again.')).toBeVisible();
  await expect(owner).toHaveURL('/admin');
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Hello Dinesh.');
});

test('Face ID opens it the next time', async () => {
  const devtools = await owner.context().newCDPSession(owner);
  await devtools.send('WebAuthn.enable');
  await devtools.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await owner.getByRole('link', { name: 'Set it up' }).click();
  await owner.getByRole('button', { name: 'Add this device' }).click();
  await expect(owner.getByText('Added. Next time, sign in with it.')).toBeVisible();
  await owner.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(owner.getByText('Everything is asleep.')).toBeVisible();
  await owner.getByRole('button', { name: 'Sign in with Face ID or fingerprint' }).click();
  await expect(owner).toHaveURL('/admin');
  await expect(owner.getByRole('link', { name: 'Set it up' })).toHaveCount(0);
});

test('an edit is on the site at once', async ({ browser }) => {
  await owner.getByRole('link', { name: 'Portfolio', exact: true }).click();
  await owner.getByRole('button', { name: 'Intro' }).click();
  await owner.getByLabel('Headline', { exact: true }).fill('I build things that stay up.');
  await owner.getByRole('button', { name: 'Experience' }).click();
  await owner.getByLabel('My role').fill('Lead Engineer');
  await expect(owner.getByText('Not live yet: Experience, Intro')).toBeVisible();
  await save();

  const page = await visitor(browser, '/');
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('I build things that stay up.');
  await expect(page.locator('#experience')).toContainText('Lead Engineer');
  expect(errors.filter((text) => /hydrat/i.test(text))).toEqual([]);
  await page.context().close();
});

test('a new project gets a card, a page and an address', async ({ browser }) => {
  await owner.getByRole('button', { name: 'Projects' }).click();
  await owner.getByRole('button', { name: 'Add new' }).click();
  await owner.getByLabel('Name or company').fill('Trail Finder');
  await owner.getByLabel('Title', { exact: true }).fill('Hikes that fit your mood');
  await owner.getByLabel('Short summary').fill('Tell it how you feel and it finds a hike.');
  await owner.getByRole('button', { name: 'Put it live' }).click();
  await expect(owner.getByText('Trail Finder. Main picture: this can\'t be empty.')).toBeVisible();
  await owner.locator('fieldset', { hasText: 'Main picture' }).locator('input[type=file]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG });
  await expect(owner.locator('fieldset', { hasText: 'Main picture' }).locator('img')).toBeVisible();
  await owner.getByLabel('Website address').fill('https://example.com/');
  for (const part of ['About it', 'What I did']) {
    const box = owner.locator('fieldset', { hasText: part }).first();
    await box.getByRole('button', { name: 'Add a line' }).click();
    await box.locator('textarea').fill(`${part}: a map for lazy Sundays.`);
  }
  await save();

  const page = await visitor(browser, '/?project=trail-finder');
  const sheet = page.getByRole('dialog', { name: 'Hikes that fit your mood' });
  await expect(sheet).toContainText('a map for lazy Sundays');
  await sheet.getByRole('button', { name: 'Try it' }).click();
  await expect(sheet.getByRole('link', { name: 'Open Trail Finder' })).toHaveAttribute('href', 'https://example.com/');
  await expect(sheet.getByRole('button', { name: 'Show me how it works' })).toHaveCount(0);
  await page.goto('/projects');
  await expect(page.locator('[data-project=trail-finder] img')).toHaveJSProperty('complete', true);
  await page.goto('/');
  await expect(page.locator('#work [data-project=trail-finder]')).toBeVisible();
  await page.context().close();
});

test('something hidden is gone from the site, also from its source', async ({ browser }) => {
  await owner.getByRole('button', { name: /^Betterment/ }).click();
  await owner.getByRole('button', { name: 'Hide from my site' }).click();
  await save();
  const page = await visitor(browser, '/projects');
  await expect(page.locator('[data-project=trail-finder]')).toBeVisible();
  await expect(page.locator('[data-project=betterment]')).toHaveCount(0);
  await page.context().close();
});

test('the owner goes back to the original site', async ({ browser }) => {
  await owner.getByText('Earlier versions').click();
  await owner.locator('.history li', { hasText: 'The original site' }).getByRole('button').click();
  await expect(owner.getByText('Your site is back to the original.')).toBeVisible();
  const page = await visitor(browser, '/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(originalOf('intro').headline);
  await expect(page.locator('#work [data-project=trail-finder]')).toHaveCount(0);
  await page.context().close();
});

test('visitors are counted with what they opened, and the owner is not', async ({ browser }) => {
  const page = await visitor(browser, '/?to=acme-recruiter&project=vialto');
  await expect(page).toHaveURL('/?project=vialto');
  const own = owner.waitForResponse('**/api/visits');
  await owner.goto('/');
  expect(await (await own).json()).toEqual({});
  const row = owner.locator('.visit', { hasText: 'Acme recruiter' });
  await expect(async () => {
    await owner.goto('/admin/visitors');
    await expect(row).toContainText('Safari on iPhone', { timeout: 3000 });
  }).toPass();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText(/here right now/);
  await row.getByRole('button').click();
  await expect(row.locator('.steps')).toContainText('Opened Vialto');
  await owner.getByLabel('Who is it for?').fill('Acme & Söhne');
  await expect(owner.locator('.link')).toHaveText('http://localhost:3000/?to=acme-sohne');
  await page.context().close();
});

for (const width of [360, 390, 768, 1440]) {
  test(`nothing overlaps or sticks out at ${width} wide`, async () => {
    await owner.setViewportSize({ width, height: width < 700 ? 844 : 900 });
    for (const path of ['/admin', '/admin/portfolio', '/admin/visitors', '/admin/office', '/admin/security']) {
      await owner.goto(path);
      await expect(owner.getByRole('heading', { level: 1 })).toBeVisible();
      await owner.waitForLoadState('networkidle');
      if (path === '/admin/office') await owner.getByRole('button', { name: 'Mars' }).click();
      const wrong = await owner.evaluate(() => {
        const faults: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth) faults.push(`page is ${document.documentElement.scrollWidth} wide`);
        const seen = [...document.querySelectorAll<HTMLElement>('main :is(button,a.btn,input,textarea,select,h1,h2,p,b)')].filter((item) => item.checkVisibility() && !item.closest('.savebar,.pick-list') && getComputedStyle(item).opacity !== '0');
        const boxes = seen.map((item) => ({ item, box: item.getBoundingClientRect() })).filter(({ box }) => box.width > 1 && box.height > 1);
        for (const [i, { item, box }] of boxes.entries()) {
          const name = `${item.tagName} "${item.textContent?.slice(0, 30)}"`;
          if (box.left < -1 || box.right > innerWidth + 1) faults.push(`${name} sticks out`);
          if (item.tagName === 'BUTTON' && box.height < 43) faults.push(`${name} is only ${box.height} high`);
          for (const { item: other, box: b } of boxes.slice(i + 1)) {
            if (item.contains(other) || other.contains(item)) continue;
            if (Math.min(box.right, b.right) - Math.max(box.left, b.left) > 2 && Math.min(box.bottom, b.bottom) - Math.max(box.top, b.top) > 2) faults.push(`${name} covers ${other.tagName} "${other.textContent?.slice(0, 30)}"`);
          }
        }
        return faults;
      });
      expect(wrong, path).toEqual([]);
    }
  });
}

test('the office: a bot answers, asks for a yes, and only then does it', async () => {
  await owner.setViewportSize({ width: 1440, height: 1000 });
  await owner.goto('/admin/office');
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Nothing waits for you');
  await expect(owner.getByText('What they do')).toBeVisible();
  await expect(owner.locator('.jobs li')).toHaveCount(9);
  await owner.getByRole('button', { name: 'Venus' }).click();
  const chat = owner.getByRole('region', { name: 'Talk to Venus' });
  await expect(chat).toContainText('Work floor, first floor');
  await chat.getByLabel('Write to Venus').fill('do you like flowers');
  await chat.getByRole('button', { name: 'Send' }).click();
  await expect(chat.locator('.log')).toContainText('Of course I look good.');

  // A bot in the picture can be tapped as well: this is where the vault is.
  await chat.getByRole('button', { name: 'Close' }).click();
  await owner.waitForTimeout(1500);
  const box = (await owner.locator('.building canvas').boundingBox())!;
  await owner.locator('.building canvas').click({ position: { x: (825 / 2000) * box.width, y: (1110 / 1190) * box.height } });
  const guard = owner.getByRole('region', { name: 'Talk to Uranus' });
  await guard.getByLabel('Write to Uranus').fill('sign everybody else out');
  await guard.getByRole('button', { name: 'Send' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('One thing needs your yes');
  await owner.getByRole('button', { name: 'Yes, do it' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Nothing waits for you');
  await expect(owner.getByText('Done, just now. Uranus asked.')).toBeVisible();
  await guard.getByRole('button', { name: 'Close' }).click();
  await owner.getByLabel('Go to a room').selectOption('Kitchen');
  await owner.getByRole('button', { name: 'Coffee break' }).click();
  await expect(owner.getByText('Coffee break. Ten minutes, says Ziva.')).toBeVisible();
});

test('the office asks for the place only on the admin side, and uses the weather there', async () => {
  const site = await owner.request.get('/');
  expect(site.headers()['permissions-policy']).toContain('geolocation=()');
  await owner.context().grantPermissions(['geolocation']);
  await owner.context().setGeolocation({ latitude: 39.1234, longitude: -94.5678 });
  const asked = owner.waitForRequest(/office\/weather/);
  const page = await owner.goto('/admin/office');
  expect(page!.headers()['permissions-policy']).toContain('geolocation=(self)');
  expect((await asked).url()).toContain('?lat=39.1&lon=-94.6');
  await expect(owner.getByText('11°C outside.')).toBeVisible();
});

/** A microphone that hears what the test puts into it. */
const hears = () => {
  const words: string[] = [];
  class Heard {
    lang = '';
    on = false;
    onresult?: (event: object) => void;
    onend?: () => void;
    start() {
      this.on = true;
      const look = () => {
        if (!this.on) return;
        const said = words.shift();
        if (!said) return void setTimeout(look, 50);
        this.onresult?.({ results: [Object.assign([{ transcript: said }], { isFinal: true })] });
        setTimeout(() => {
          if (!this.on) return;
          this.on = false;
          this.onend?.();
        }, 100);
      };
      look();
    }
    stop() {
      this.on = false;
    }
    abort() {
      this.on = false;
    }
  }
  Object.assign(window, { words, SpeechRecognition: Heard, webkitSpeechRecognition: Heard });
};
const say = (page: Page, text: string) => page.evaluate((line) => void (window as unknown as { words: string[] }).words.push(line), text);

test('Ziva wakes up, listens, answers and opens pages by voice', async ({ browser }) => {
  const context = await browser.newContext({ storageState: await owner.context().storageState(), viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  await context.addInitScript(hears);
  const page = await context.newPage();
  await page.goto('/admin/portfolio');
  const corner = page.getByRole('complementary', { name: 'Ziva' });
  await corner.getByRole('button', { name: 'Wake Ziva' }).click();
  await expect(corner.getByRole('status')).toContainText("I'm Ziva");
  await expect(corner).toHaveAttribute('data-doing', 'listening');

  await say(page, 'Hey Ziva, open the visitors page');
  await expect(page).toHaveURL('/admin/visitors');
  await expect(corner).toHaveAttribute('data-guiding', 'true');
  await expect(corner).toHaveAttribute('data-doing', 'listening');
  await say(page, 'why do you like the dark');
  await expect(corner.getByRole('status')).toContainText('Haha!');
  await expect(corner).toHaveAttribute('data-doing', 'listening');

  // In every corner and size, all of her stays on the screen.
  for (const [x, y] of [[20, 120], [370, 120], [20, 820], [370, 820]]) {
    const orb = (await corner.locator('.orb').boundingBox())!;
    await page.mouse.move(orb.x + orb.width / 2, orb.y + orb.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 5 });
    await page.mouse.up();
    await corner.getByRole('button', { name: /^Make Ziva/ }).click();
    await page.waitForTimeout(700);
    for (const part of await corner.locator('.orb, .bubble, .orb-tools button').all()) {
      const box = (await part.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
    }
  }
  await expect(corner).toHaveAttribute('data-doing', 'listening');
  await say(page, 'good night Ziva');
  await expect(corner).toHaveAttribute('data-doing', 'asleep');
  await context.close();
});

test('the big Ziva on the overview answers too, and her face only shows while she feels something', async ({ browser }) => {
  const context = await browser.newContext({ storageState: await owner.context().storageState(), viewport: { width: 390, height: 844 }, permissions: ['microphone'] });
  await context.addInitScript(hears);
  const page = await context.newPage();
  await page.goto('/admin');
  const big = page.getByRole('region', { name: 'Ziva' });
  const light = big.locator('canvas');
  const corner = page.getByRole('complementary', { name: 'Ziva' });
  await expect(light).toHaveAttribute('data-shape', 'core');
  await expect(corner).toHaveCount(0);
  await big.getByRole('button', { name: 'Wake Ziva' }).click();
  await expect(big).toHaveAttribute('data-doing', 'listening');
  for (let joke = 0; joke < 2; joke++) {
    await say(page, 'tell me a joke');
    await expect(light).toHaveAttribute('data-shape', ':laugh');
    await expect(big).toHaveAttribute('data-doing', 'listening');
    await expect(light).toHaveAttribute('data-shape', /^\w+$/, { timeout: 8000 });
    await page.waitForTimeout(1500);
    await expect(light).toHaveAttribute('data-shape', /^(core|bloom|torus|helix)$/);
  }
  // Scrolled away from the big one, she is in the corner, and still listening.
  await page.mouse.wheel(0, 2000);
  await expect(corner).toHaveAttribute('data-doing', 'listening');
  await context.close();
});

test('Ziva remembers, in her room, by writing', async () => {
  await owner.getByRole('link', { name: 'Ziva', exact: true }).click();
  const write = async (text: string) => {
    await owner.getByLabel('Write to Ziva').fill(text);
    await owner.getByRole('button', { name: 'Send' }).click();
  };
  await write('Call me Commander');
  await expect(owner.getByText('She calls you Commander.')).toBeVisible();
  await write('Remember that I like filter coffee');
  await expect(owner.locator('.list li', { hasText: 'I like filter coffee' })).toBeVisible();
  await owner.getByRole('button', { name: 'Forget this' }).click();
  await expect(owner.locator('.list li')).toHaveCount(0);
  await owner.getByRole('button', { name: 'Español' }).click();
  await write('¿Quién vino hoy?');
  await expect(owner.locator('.log li').last()).toContainText(/Hoy|semana/);
  await owner.getByRole('button', { name: 'English' }).click();
  await expect(owner.getByRole('button', { name: 'Who came by today?' })).toBeVisible();
});

test('wrong passcodes are stopped', async ({ browser }) => {
  const page = await visitor(browser, '/adminlogin');
  for (let i = 0; i < 6; i++) {
    await page.getByLabel('Passcode').fill(`guess ${i}`);
    await page.getByRole('button', { name: 'Sign in and wake everything' }).click();
    await expect(page.locator('.said')).toHaveText(i < 5 ? 'That is not the passcode.' : /Too many wrong tries/);
    await page.getByLabel('Passcode').fill('');
  }
  await page.context().close();
});
