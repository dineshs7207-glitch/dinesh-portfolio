import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';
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
  // The 3D city only runs in its own test: without a graphics card it would slow the others down.
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, storageState: { cookies: [], origins: [{ origin: 'http://localhost:3000', localStorage: [{ name: 'city-rests', value: 'yes' }] }] } });
  owner = await context.newPage();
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
  await devtools.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, hasPrf: true, isUserVerified: true, automaticPresenceSimulation: true } });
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

test('a booking link gives visitors a button, and without one there is none', async ({ browser }) => {
  const link = 'https://example.com/book';
  const book = (page: Page) => page.getByRole('link', { name: 'Book a meeting' });
  const page = await visitor(browser, '/');
  await expect(page.locator('#contact')).toContainText('Email me, or ask');
  await expect(book(page)).toHaveCount(0);

  await owner.getByRole('button', { name: 'Intro' }).click();
  await owner.getByLabel('Booking link').fill(link);
  await save();
  await page.reload();
  await expect(book(page)).toHaveAttribute('href', link);
  await expect(page.locator('#contact')).toContainText('pick a time to meet');
  await page.context().route(link, (route) => route.fulfill({ body: 'Pick a time' }));
  const told = page.waitForRequest((request) => request.url().endsWith('/beat') && !!request.postData()?.includes('"booking"'));
  await book(page).click(); // a page that can't be shown here opens in a new tab
  await told;
  await expect(page.getByRole('dialog')).toHaveCount(0);

  const google = 'https://calendar.app.google/abc123';
  await owner.getByLabel('Booking link').fill(google);
  await save();
  await page.context().route(`${google}?gv=true`, (route) => route.fulfill({ contentType: 'text/html', body: 'Select an appointment time' }));
  await page.reload();
  await book(page).click();
  const dialog = page.getByRole('dialog', { name: 'Book a meeting' });
  await expect(dialog.frameLocator('iframe').getByText('Select an appointment time')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Open the booking page in a new tab' })).toHaveAttribute('href', google);
  await dialog.getByRole('button', { name: 'Close booking' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(book(page)).toBeFocused();

  // The owner connects the calendar, and from then on visitors book in the site's own design.
  const panel = owner.getByRole('region', { name: 'Booking on your site' });
  await expect(panel.getByRole('button', { name: 'Copy the script' })).toBeVisible();
  await panel.getByLabel('Web app address').fill('http://localhost:4100/macros/s/test/nothing');
  await panel.getByRole('button', { name: 'Connect my calendar' }).click();
  await expect(panel.getByRole('status')).toContainText('not the address of a web app');
  await panel.getByLabel('Web app address').fill('http://localhost:4100/macros/s/test/exec');
  for (const day of ['Sunday', 'Saturday']) await panel.getByLabel(day).check();
  for (const width of [360, 1440]) {
    await owner.setViewportSize({ width, height: 900 });
    expect(await owner.evaluate(crowded)).toEqual([]);
  }
  await panel.getByRole('button', { name: 'Connect my calendar' }).click();
  await expect(panel.getByRole('status')).toContainText('Visitors can now book on your site.');

  // Only a few bookings for each visitor and each email address, so that the test can run again and again.
  const email = `ana-${Date.now()}@example.com`;
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': email });
  await book(page).click();
  await dialog.locator('.hours button').first().click();
  await dialog.getByLabel('Your name').fill('Too Late');
  await dialog.getByLabel('Your email').fill(email);
  await dialog.getByRole('button', { name: 'Book this time' }).click();
  await expect(dialog.getByRole('alert')).toContainText('Somebody just took that time');
  await dialog.locator('.days button:enabled').nth(2).click();
  await dialog.locator('.hours button').nth(1).click();
  await expect(dialog.getByLabel('Your email')).toHaveValue(email);
  await dialog.getByLabel('Your name').fill('Ana Gomez');
  await dialog.getByRole('button', { name: 'Book this time' }).click();
  await expect(dialog.getByRole('heading', { name: "You're booked, Ana" })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Video link' })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(dialog).toHaveCount(0);
  expect((await page.request.post('/api/booking', { data: {}, headers: { origin: 'https://evil.example' } })).status()).toBe(403);
  await panel.getByRole('button', { name: 'Turn off' }).click();
  await expect(panel.getByRole('button', { name: 'Copy the script' })).toBeVisible();

  await owner.getByLabel('Booking link').fill('');
  await save();
  await page.reload();
  await expect(page.locator('#contact')).toContainText('Email me, or ask');
  await expect(book(page)).toHaveCount(0);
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
  await expect(page.locator('.tile')).toHaveCount(4);
  await expect(page.locator('[data-project=betterment]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Page 2' }).click();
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

/** What covers something else, sticks out of the page or is too small for a finger. Runs in the page. */
const crowded = () => {
  const faults: string[] = [];
  if (document.documentElement.scrollWidth > innerWidth) faults.push(`page is ${document.documentElement.scrollWidth} wide`);
  const seen = [...document.querySelectorAll<HTMLElement>('main :is(button,a.btn,input,textarea,select,h1,h2,p,b)')].filter((item) => item.checkVisibility() && !item.closest('.savebar,.pick-list,.signs') && getComputedStyle(item).opacity !== '0');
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
};

for (const width of [360, 390, 768, 1440]) {
  test(`nothing overlaps or sticks out at ${width} wide`, async () => {
    await owner.setViewportSize({ width, height: width < 700 ? 844 : 900 });
    for (const path of ['/admin', '/admin/today', '/admin/portfolio', '/admin/visitors', '/admin/office', '/admin/vault', '/admin/computers', '/admin/security']) {
      await owner.goto(path);
      await expect(owner.getByRole('heading', { level: 1 })).toBeVisible();
      await owner.waitForLoadState('networkidle');
      if (path === '/admin/office') await owner.getByRole('button', { name: 'Mars' }).click();
      const wrong = await owner.evaluate(crowded);
      expect(wrong, path).toEqual([]);
    }
  });
}

test('the city: it wakes, flies, goes inside, opens an office and shows an ad', async () => {
  test.setTimeout(150_000);
  await owner.setViewportSize({ width: 800, height: 600 });
  await owner.goto('/admin');
  await owner.getByRole('button', { name: 'Wake the city' }).click();
  await expect(owner.locator('.metro[data-ready=true]')).toBeVisible({ timeout: 60_000 });
  const tools = (name: string) => owner.getByRole('button', { name, exact: true }).click();
  await tools('Places');
  await owner.getByLabel('Find a place').fill('tokyo');
  await owner.locator('.sheet .choices button').first().click();
  await expect(owner.locator('.place h2')).toHaveText('Tokyo');
  await tools('Places');
  await owner.getByLabel('Find a place').fill('headq');
  await owner.locator('.sheet .choices button').first().click();
  await owner.getByRole('button', { name: 'Go inside' }).click();
  await expect(owner.locator('.metro[data-mode=inside]')).toBeVisible({ timeout: 40_000 });
  await owner.getByRole('button', { name: 'Go outside' }).click();
  await expect(owner.locator('.metro[data-mode=inside]')).toHaveCount(0);
  await tools('Garage');
  await owner.locator('.sheet .choices button').first().click();
  await expect(owner.getByRole('button', { name: 'Get out' })).toBeVisible();
  await tools('Back above');

  await tools('Offices');
  await owner.locator('.sheet').getByLabel('Name').fill('My Tokyo channel');
  await owner.getByLabel('In which city').selectOption('tokyo');
  await owner.getByRole('button', { name: 'Build it' }).click();
  await expect(owner.locator('.glass').getByText('My Tokyo channel').first()).toBeVisible();
  await tools('Screens');
  await owner.getByLabel('Large line').fill('Summer sale');
  await owner.getByLabel('Small line').fill('Everything new');
  await owner.getByRole('button', { name: 'Show it' }).click();
  await expect(owner.locator('.sheet').getByText('Summer sale')).toBeVisible();
  const kept = await (await owner.request.get('/api/admin/city')).json();
  expect(kept.offices[0]).toMatchObject({ name: 'My Tokyo channel', quarter: 'tokyo' });
  expect(kept.ads[0]).toMatchObject({ title: 'Summer sale' });
  for (const width of [360, 768, 1440]) {
    await owner.setViewportSize({ width, height: 844 });
    expect(await owner.evaluate(crowded), `panel at ${width}`).toEqual([]);
  }
  await owner.locator('.sheet .shut').click();
  await tools('Rest');
  await expect(owner.getByRole('heading', { name: 'The city is resting.' })).toBeVisible();
});

test('the vault: encrypted here, opened by passcode or Face ID, and locked again', async () => {
  await owner.setViewportSize({ width: 1440, height: 1000 });
  const sent: string[] = [];
  owner.on('request', (request) => request.url().includes('/api/admin/vault') && sent.push(request.postData() ?? ''));
  await owner.goto('/admin/vault');
  await owner.getByLabel('Vault passcode').fill('a much longer secret');
  await owner.getByLabel('The same passcode again').fill('a much longer secret');
  await owner.getByRole('button', { name: 'Make my vault' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Your vault is open');

  await owner.getByRole('button', { name: 'Add a password' }).click();
  await owner.getByLabel('Name', { exact: true }).fill('Netflix');
  await owner.getByLabel('Website').fill('netflix.com');
  await owner.getByLabel('Username or email').fill('film-fan');
  await owner.getByRole('button', { name: 'Make a strong one' }).click();
  expect((await owner.getByLabel('Password', { exact: true }).inputValue()).length).toBe(20);
  await owner.getByLabel('Password', { exact: true }).fill('popcorn-4-ever');
  await owner.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(owner.getByText('Netflix is saved.')).toBeVisible();

  await owner.getByLabel('Choose the file with your passwords').setInputFiles({ name: 'passwords.csv', mimeType: 'text/csv', buffer: Buffer.from('name,url,username,password,note\r\nBank,https://bank.example/login,me,"a ""quoted"", one","two\nlines"\r\n,https://www.shop.example,you,shop-pass,\r\n') });
  await expect(owner.getByText('2 passwords came in')).toBeVisible();
  await owner.getByRole('button', { name: 'Show Bank' }).click();
  await expect(owner.locator('.logins code')).toHaveText('a "quoted", one');
  await expect(owner.locator('.logins')).toContainText('shop.example');
  await owner.getByRole('button', { name: 'Use Face ID on this device' }).click();
  await expect(owner.getByText('This device can open the vault now.')).toBeVisible();

  // Loading the page again closes it, and being signed in does not open it.
  await owner.reload();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Prove it’s you');
  await owner.getByLabel('Vault passcode').fill('wrong');
  await owner.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expect(owner.getByText('That is not the passcode of your vault.')).toBeVisible();
  await owner.getByRole('button', { name: 'Unlock with Face ID' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('3 passwords');
  await owner.getByLabel('New passcode').fill('another long secret');
  await owner.getByLabel('The new one again').fill('another long secret');
  await owner.getByRole('button', { name: 'Change it' }).click();
  await expect(owner.getByText('The vault has a new passcode.')).toBeVisible();
  await owner.getByRole('button', { name: 'Lock it now' }).click();
  await owner.getByLabel('Vault passcode').fill('another long secret');
  await owner.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('3 passwords');
  await owner.getByLabel('Find a password').fill('film');
  await expect(owner.locator('.logins li')).toHaveCount(1);
  await owner.getByRole('button', { name: 'Delete Netflix' }).click();
  await owner.getByRole('button', { name: 'Yes, delete' }).click();
  await expect(owner.getByText('Netflix is deleted.')).toBeVisible();

  // Nothing readable ever left the browser: no password, no name, no passcode.
  expect(sent.join('\n')).not.toMatch(/popcorn|Netflix|film-fan|shop-pass|quoted|long secret|longer secret|"prf"/);
});

for (const width of [360, 1440]) {
  test(`nothing overlaps in the open vault at ${width} wide`, async () => {
    await owner.setViewportSize({ width, height: 844 });
    await owner.goto('/admin/vault');
    await owner.getByRole('button', { name: 'Unlock with Face ID' }).click();
    await expect(owner.getByRole('heading', { level: 1 })).toHaveText('2 passwords');
    await owner.getByRole('button', { name: 'Show Bank' }).click();
    await owner.getByRole('button', { name: 'Add a password' }).click();
    expect(await owner.evaluate(crowded)).toEqual([]);
  });
}

test('the owner connects a mailbox for warnings', async () => {
  await owner.goto('/admin/security');
  await owner.getByLabel('The Gmail address that sends').fill('alerts@example.com');
  await owner.getByLabel('Its app password').fill('wrong wrong wrong');
  await owner.getByRole('button', { name: 'Connect and send a test' }).click();
  await expect(owner.getByText('Gmail did not accept that.')).toBeVisible();
  await owner.getByLabel('Its app password').fill('abcd efgh ijkl mnop');
  await owner.getByRole('button', { name: 'Connect and send a test' }).click();
  await expect(owner.getByText('A test email is on its way to alerts@example.com.')).toBeVisible();
  await expect(owner.getByText('From alerts@example.com to alerts@example.com.')).toBeVisible();
});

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
  await page.goto('/admin/today');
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
    await expect(light).toHaveAttribute('data-shape', /^(core|bloom|torus|helix|logo)$/);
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

test('her own browser: a search, a result by its name, a question about it, and a yes before anything is booked', async () => {
  await owner.setViewportSize({ width: 1440, height: 900 });
  await owner.goto('/admin/ziva');
  const say = async (text: string) => {
    await owner.getByLabel('Write to Ziva').fill(text);
    await owner.getByLabel('Write to Ziva').press('Enter');
  };
  const heard = owner.getByLabel('What was said').locator('li').last();
  const browser = owner.getByRole('region', { name: 'Ziva’s browser' });
  const address = browser.getByLabel('Address');
  await say('What are the best Indian restaurants near me?');
  await expect(browser).toBeVisible();
  await expect(heard).toContainText('Here is what I found');
  await expect(address).toHaveValue(/find\?q=best%20Indian%20restaurants/);
  const screen = browser.locator('canvas');
  await expect.poll(() => screen.evaluate((canvas: HTMLCanvasElement) => { const [r, g, b] = canvas.getContext('2d')!.getImageData(canvas.width - 20, canvas.height - 20, 1, 1).data; return r > 200 && g > 200 && b < 90; })).toBe(true);
  for (const width of [360, 768, 1440]) {
    await owner.setViewportSize({ width, height: 844 });
    const box = (await browser.boundingBox())!;
    expect(box.x, `browser ${width}`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `browser ${width}`).toBeLessThanOrEqual(width);
    expect(await browser.evaluate((element) => element.scrollWidth <= element.clientWidth), `browser ${width}`).toBe(true);
  }
  await say('Open Paradise Biryani');
  await expect(address).toHaveValue(/paradise$/);
  await say('Do they sell chicken biryani?');
  await expect(address).toHaveValue(/menu$/); // she looked it up on their menu
  await expect(heard).toContainText('14 dollars');
  await owner.screenshot({ path: 'e2e/.log/browser-1440.png' });
  await owner.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => screen.evaluate((canvas: HTMLCanvasElement) => canvas.height > canvas.width)).toBe(true); // the version for a phone
  await owner.waitForTimeout(600);
  await owner.screenshot({ path: 'e2e/.log/browser-390.png' });
  await owner.setViewportSize({ width: 1440, height: 900 });
  await say('Do they have pizza?');
  await expect(heard).toContainText("I don't see pizza here");
  await browser.getByRole('button', { name: 'Back' }).click();
  await expect(address).toHaveValue(/paradise$/);
  await say('click book a table');
  await expect(heard).toContainText('Should I press it?');
  await say('no');
  await expect(heard).toContainText('left it alone');

  // It stays while the pages change, and each bot has one of its own.
  await owner.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Computers' }).click();
  await expect(browser).toBeVisible();
  await browser.getByRole('button', { name: 'Close' }).click();
  await expect(browser).toHaveCount(0);
  await owner.goto('/admin/ziva');
  await say('Mars, search for biryani');
  await expect(owner.getByRole('region', { name: 'Mars’s browser' })).toBeVisible();
  await expect(heard).toContainText(/Mars is on it|Here is what I found/);
  await owner.getByRole('region', { name: 'Mars’s browser' }).getByRole('button', { name: 'Close' }).click();
  await expect(owner.getByRole('region', { name: 'Mars’s browser' })).toHaveCount(0);
  await say('Show me my logo');
  await expect(owner.locator('.stage canvas')).toHaveAttribute('data-shape', 'logo');
  await owner.waitForTimeout(1500);
  await owner.screenshot({ path: 'e2e/.log/logo.png' });
});

/** Stands in for the app on the laptop: does what it is told, and shows a picture when somebody looks. */
async function laptop(request: APIRequestContext, code: string, picture: Buffer) {
  const post = (step: string, data: object | Buffer, key?: string) => request.post(`/api/laptop/${step}`, { data, headers: { ...(key && { authorization: `Bearer ${key}` }), ...(Buffer.isBuffer(data) && { 'content-type': 'image/jpeg' }) } });
  const paired = await post('pair', { code, name: 'MY-LAPTOP' });
  expect(paired.status()).toBe(200);
  const { token } = await paired.json();
  const did: Record<string, unknown>[] = [];
  let on = true;
  const done = (order: Record<string, unknown>) => {
    if (order.act === 'look') return { ok: true, marks: [{ n: 1, name: 'Search', x: 0.2, y: 0.1, w: 0.2, h: 0.05 }, { n: 2, name: 'Sign in', x: 0.8, y: 0.1, w: 0.1, h: 0.05 }] };
    if (order.act === 'click' && order.text === 'buy now' && !order.sure) return { ok: false, asks: 'press', name: 'Buy now' };
    return { ok: true, name: order.act === 'address' ? 'youtube.com' : 'Search' };
  };
  const work = (async () => {
    let results: object[] = [];
    while (on) {
      const answer = await (await post('next', { results }, token)).json();
      results = (answer.orders ?? []).map((order: Record<string, unknown>) => {
        did.push(order);
        return { id: order.id, result: done(order) };
      });
      if (answer.watch) await post('screen', picture, token);
    }
  })().catch(() => undefined);
  return { did, token, end: async () => { on = false; await post('bye', {}, token); await work; } };
}

test('called by name: a bot comes, the team meets, shares the work and reports back', async ({ browser }) => {
  const context = await browser.newContext({ storageState: await owner.context().storageState(), viewport: { width: 1440, height: 900 }, permissions: ['microphone'] });
  await context.addInitScript(hears);
  const page = await context.newPage();
  page.on('pageerror', (error) => faults.push(error.message));
  await page.goto('/admin/ziva');
  const big = page.getByRole('region', { name: 'Ziva', exact: true });
  await page.getByRole('button', { name: 'Come when I call: off' }).click();
  await expect(big.getByText('Asleep. Say “Hey Ziva”, or tap her.')).toBeVisible();

  // Talk in the room is not for her.
  await say(page, 'I think Mars is red');
  await page.waitForTimeout(900);
  await expect(big).toHaveAttribute('data-doing', 'asleep');
  await say(page, 'Hey Mars');
  await expect(big.locator('.said')).toContainText('What happened?');
  await expect(big.locator('.face')).toHaveText('Mars');
  await expect(big.locator('.said')).toHaveText('Mars is listening.');
  await say(page, 'Ziva, open the visitors page');
  await expect(page).toHaveURL('/admin/visitors');

  // After loading again the browser wants one tap, and then she comes from any page.
  await page.reload();
  const corner = page.getByRole('complementary', { name: 'Ziva' });
  await page.getByRole('heading', { level: 1 }).click();
  await expect(corner).toHaveAttribute('data-near', 'true');
  await say(page, 'Ziva, call a meeting');
  await expect(page).toHaveURL('/admin/office');
  const meeting = page.getByRole('region', { name: 'The meeting' });
  await expect(meeting).toContainText('this is your team');
  await expect(meeting).toContainText('What do we work on, boss?', { timeout: 40_000 });
  await expect(meeting.getByRole('status')).toHaveText('The whole team is listening.');
  await say(page, 'what do you think of my site');
  await expect(meeting.locator('.log li').last()).toHaveText('ZivaThen we show it to more people.');
  await expect(meeting.locator('.log')).toContainText('VenusAnd I look good on it.');
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const boxes = [];
    for (const part of await meeting.locator('.head, .log, [role=status], .ask').all()) boxes.push((await part.boundingBox())!);
    for (let i = 1; i < boxes.length; i++) expect(boxes[i].y).toBeGreaterThanOrEqual(boxes[i - 1].y + boxes[i - 1].height - 1);
    await expect(corner.locator('.orb')).toBeHidden(); // she would lie over the panel
    await meeting.locator('..').evaluate((building) => building.scrollIntoView({ block: 'start' }));
    await page.waitForTimeout(500);
    await page.screenshot({ path: `e2e/.log/meeting-${width}.png` });
  }

  await expect(meeting.getByRole('status')).toHaveText('The whole team is listening.');
  await say(page, 'find the best Indian restaurants and check my site speed');
  const jobs = page.getByRole('region', { name: 'Jobs for the team' });
  await expect(jobs.locator('li')).toHaveCount(2);
  await expect(meeting).toContainText('Boss, the team is back.', { timeout: 40_000 });
  await expect(meeting).toContainText('I found Paradise Biryani House and Bawarchi Indian Grill.');
  await expect(jobs.locator('li[data-state=done]')).toHaveCount(2);
  await expect(meeting).toContainText('a little proud');
  await expect(meeting.getByRole('status')).toHaveText('The whole team is listening.');
  await say(page, 'thank you everyone');
  await expect(meeting).toHaveCount(0, { timeout: 25_000 });
  await jobs.getByRole('button', { name: 'See the page' }).click();
  await expect(page.getByRole('region', { name: /browser$/ })).toBeVisible();
  await context.close();
});

test('the laptop: connected with a code, opened once more, and used by hand and by asking', async ({ request }) => {
  await owner.setViewportSize({ width: 1440, height: 900 });
  await owner.goto('/admin/computers');
  // Only the app gets in there, and only with its own key.
  expect((await request.post('/api/laptop/next', { data: { results: [] } })).status()).toBe(401);
  expect((await request.post('/api/laptop/pair', { data: { code: 'X', name: 'x' }, headers: { origin: 'http://localhost:3000' } })).status()).toBe(403);
  const app = await request.get('/laptop/Ziva.exe');
  expect((await app.body()).subarray(0, 2).toString()).toBe('MZ');

  await owner.getByRole('button', { name: 'Give me a code' }).click();
  const code = (await owner.locator('.code').textContent())!;
  expect(code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const picture = Buffer.from(await owner.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#ff0000';
    pen.fillRect(0, 0, 1280, 720);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }), 'base64');
  const there = await laptop(request, code, picture);
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Show that it’s you');
  for (const width of [360, 1440]) {
    await owner.setViewportSize({ width, height: 844 });
    expect(await owner.evaluate(crowded), `door ${width}`).toEqual([]);
  }
  expect((await owner.request.get('/api/admin/computers/screen')).status()).toBe(403);
  await owner.getByLabel('Your passcode for the admin').fill('not this one');
  await owner.getByRole('button', { name: 'Open my laptop' }).click();
  await expect(owner.getByRole('status').first()).toContainText('That is not the passcode');
  await owner.getByRole('button', { name: 'Open with Face ID' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('MY-LAPTOP');

  const screen = owner.locator('.monitor canvas');
  await expect.poll(() => screen.evaluate((canvas: HTMLCanvasElement) => canvas.width === 1280 && canvas.getContext('2d')!.getImageData(600, 300, 1, 1).data[0] > 240)).toBe(true);
  const box = (await screen.boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(1280 / 720, 1);
  await screen.click({ position: { x: box.width / 4, y: box.height / 2 } });
  await expect.poll(() => there.did.length).toBe(1);
  expect(there.did[0]).toMatchObject({ act: 'click', sure: true });
  expect(there.did[0].x as number).toBeCloseTo(0.25, 1);
  expect(there.did[0].y as number).toBeCloseTo(0.5, 1);
  await owner.keyboard.type('hi');
  await owner.keyboard.press('Enter');
  await screen.dblclick();
  await screen.click({ button: 'right' });
  await expect.poll(() => there.did.slice(1).map(({ act, text, key }) => text ?? key ?? act)).toEqual(['h', 'i', 'enter', 'double', 'right']);

  await owner.getByRole('button', { name: 'Show numbers' }).first().click();
  await owner.getByRole('button', { name: '2, Sign in' }).click();
  await expect.poll(() => there.did.at(-1)).toMatchObject({ act: 'click', n: 2 });
  await expect(owner.locator('.mark')).toHaveCount(0);

  // By asking her. What could cost something waits for a yes.
  const corner = owner.getByRole('complementary', { name: 'Ziva' });
  await owner.getByRole('button', { name: 'Open YouTube' }).click();
  await expect(corner.getByRole('status')).toContainText('Opening youtube.com');
  expect(there.did.at(-1)).toMatchObject({ act: 'address', text: 'https://youtube.com' });
  for (const width of [360, 768, 1440]) {
    await owner.setViewportSize({ width, height: 844 });
    expect(await owner.evaluate(crowded), `screen ${width}`).toEqual([]);
  }
  await owner.getByRole('button', { name: 'Close the screen' }).click();
  await expect(owner.getByRole('heading', { level: 1 })).toHaveText('Show that it’s you');
  await there.end();
  await expect(owner.getByText('Your laptop is not connected right now.')).toBeVisible();
  await owner.getByRole('button', { name: 'Remove MY-LAPTOP' }).click();
  await owner.getByRole('button', { name: 'Yes, remove' }).click();
  await expect(owner.getByText('None yet.')).toBeVisible();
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
