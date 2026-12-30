/**
 * Takes the screenshots shown with each project. Start the site first, then:
 *   node scripts/shots.mjs [project ...]
 * CAFE_URL can point to a local copy of the café site, and SAMPLES_URL to one of the sample websites.
 */
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const SITE = process.env.SITE_URL ?? 'http://localhost:3000';
const CAFE = process.env.CAFE_URL ?? 'https://betweenus.dineshrevanths.tech/';
const SAMPLES = process.env.SAMPLES_URL ?? 'https://samples.dineshrevanths.tech';
const OUT = fileURLToPath(new URL('../public/shots/', import.meta.url));
const only = process.argv.slice(2);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const open = async (url, phone) => {
  const page = await browser.newPage({ viewport: phone ? { width: 390, height: 780 } : { width: 1280, height: 800 }, deviceScaleFactor: phone ? 2 : 1.5, isMobile: !!phone, hasTouch: !!phone });
  await page.goto(url, { waitUntil: 'load' });
  await wait(2500);
  return page;
};
const save = async (page, name, phone, clip) => {
  const picture = await page.screenshot({ clip });
  await sharp(picture).resize(phone ? 780 : 1280, phone ? 1560 : 800, { fit: 'cover', position: 'top' }).webp({ quality: 82 }).toFile(`${OUT}${name}.webp`);
};
const press = (page, name, role = 'button') => page.getByRole(role, { name }).first().click();

/** The working models are part of this site, so they are taken from it, one moment at a time. */
async function model(id, heading, moments) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 2 });
  const easel = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`${SITE}/?project=${id}`);
  await page.addStyleTag({ content: '.split{grid-template-columns:0 1fr!important}.readme,.buddy-home,.watch,.demo .hint,.demo .fine{display:none!important}.try{grid-column:2}*{outline:0!important}' });
  await wait(1200);
  for (const [i, moment] of moments.entries()) {
    await moment(page);
    const card = (await page.locator('.demo>:not(.hint):not(.fine)').first().screenshot()).toString('base64');
    // The model alone, on a clean desk.
    await easel.setContent(`<body style="margin:0;height:800px;box-sizing:border-box;padding:44px 60px;display:flex;flex-direction:column;justify-content:center;gap:28px;background:linear-gradient(160deg,#fbfaf7,#d9e1fa);font:700 44px system-ui;letter-spacing:-.03em;color:#17213f">${heading}<img style="max-width:100%;max-height:590px;align-self:center;border-radius:26px;box-shadow:0 24px 60px rgba(23,33,63,.2)" src="data:image/png;base64,${card}">`);
    await save(easel, `${id}-${i + 1}`);
  }
  await page.close();
}
/** Presses it as he does when he shows a project. */
const push = async (page, name) => {
  await page.locator(`[data-tour="${name}"]:not([disabled])`).first().waitFor({ state: 'attached' });
  await target(page, name).evaluate((element) => element.click());
};
const target = (page, name) => page.locator(`[data-tour="${name}"]`).first();

/** A sample website: its opening, a moment of the scene that is tied to the scrolling (0 to 1), and one more part. */
async function sample(id, moment, part, above = 90) {
  const to = async (page, where) => {
    await page.evaluate(([at, above]) => {
      const element = document.querySelector(typeof at === 'string' ? at : '#stage, #track');
      scrollTo({ top: element.getBoundingClientRect().top + scrollY + (typeof at === 'string' ? -above : at * (element.offsetHeight - innerHeight)), behavior: 'instant' });
    }, [where, above]);
    await wait(3000);
  };
  for (const phone of [false, true]) {
    const page = await open(`${SAMPLES}/${id}/`, phone);
    await wait(5000); // for its opening
    await save(page, `${id}-${phone ? 4 : 1}`, phone);
    if (!phone) {
      await sharp(`${OUT}${id}-1.webp`).toFile(fileURLToPath(new URL(`../public/projects/${id}.webp`, import.meta.url)));
      await to(page, moment);
      await save(page, `${id}-2`);
    }
    await to(page, part);
    await save(page, `${id}-${phone ? 5 : 3}`, phone);
    await page.close();
  }
}

const jobs = {
  async 'betwen-us'() {
    let page = await open(CAFE);
    await page.mouse.wheel(0, 500);
    await wait(2500);
    await save(page, 'betwen-us-1');
    await page.locator('section', { hasText: 'Choose your drink' }).last().scrollIntoViewIfNeeded();
    await page.getByText('Choose your drink').first().evaluate((element) => element.closest('section').scrollIntoView());
    await wait(3500);
    await save(page, 'betwen-us-2');
    await page.goto(new URL('menu/', CAFE).href);
    await wait(3000);
    await save(page, 'betwen-us-3');
    await page.close();
    page = await open(CAFE, true);
    await save(page, 'betwen-us-4', true);
    await page.goto(new URL('menu/', CAFE).href);
    await wait(3000);
    await save(page, 'betwen-us-5', true);
    await page.close();
  },
  dentist: () => sample('dentist', 0.55, '#prices'),
  'law-firm': () => sample('law-firm', 0.7, '#fees'),
  'real-estate': () => sample('real-estate', 0.37, '#hours', 0),
  vialto: () => model('vialto', 'Mobility cases', [
    async (page) => push(page, 'case-0'),
    async (page) => { await push(page, 'run'); await wait(500); },
    async (page) => { await target(page, 'approve').waitFor(); await wait(700); },
    async (page) => { await push(page, 'approve'); await wait(1600); },
  ]),
  betterment: () => model('betterment', 'Trade desk', [
    async () => wait(200),
    async (page) => { await target(page, 'amount').fill('30000'); await wait(500); },
    async (page) => { await target(page, 'amount').fill('5000'); await push(page, 'order'); await wait(500); },
    async (page) => { await wait(5000); await target(page, 'ledger').scrollIntoViewIfNeeded(); },
  ]),
  'state-of-ny': () => model('state-of-ny', 'Payment servers', [
    async () => wait(2500),
    async (page) => { await push(page, 'server-1'); await wait(2000); },
    async (page) => { await push(page, 'server-1'); await wait(1500); await push(page, 'release'); await wait(3500); },
    async (page) => { await target(page, 'totals').waitFor({ timeout: 40000 }); await wait(800); },
  ]),
  healthcare: () => model('healthcare', 'Eligibility and claims', [
    async (page) => { await push(page, 'member-0'); await wait(600); },
    async (page) => { await push(page, 'submit'); await wait(2200); },
    async (page) => { await push(page, 'approval'); await wait(2200); },
    async (page) => { await push(page, 'submit'); await wait(3000); },
  ]),
  async nexora() {
    const page = await open(`${SITE}/apps/nexora/index.html`);
    await save(page, 'nexora-1');
    for (const [i, name] of ['Pipeline', 'Schedule', 'Finance', 'Automations', 'Growth'].entries()) {
      await press(page, name, 'link');
      await wait(1400);
      await save(page, `nexora-${i + 2}`);
    }
    await page.close();
  },
  async balam() {
    const page = await open(`${SITE}/apps/balam/index.html`, true);
    await press(page, 'Add Full body basics');
    await wait(1200);
    await save(page, 'balam-1', true);
    await press(page, 'Exercises', 'tab');
    await wait(1200);
    await save(page, 'balam-2', true);
    await page.getByText('Push-ups', { exact: true }).first().click();
    await wait(1800);
    await save(page, 'balam-4', true);
    await page.goBack();
    await wait(900);
    await press(page, 'Dashboard', 'tab');
    await wait(1200);
    await save(page, 'balam-5', true);
    await press(page, 'Home', 'tab');
    await wait(600);
    await press(page, 'Start Full body basics');
    await wait(14000);
    await save(page, 'balam-3', true);
    await page.close();
  },
};
const results = await Promise.allSettled((only.length ? only : Object.keys(jobs)).map((id) => jobs[id]()));
results.filter(({ reason }) => reason).forEach(({ reason }) => console.error(reason));
await browser.close();
process.exit(results.some(({ reason }) => reason) ? 1 : 0);
