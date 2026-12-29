import { mkdirSync, rmSync } from 'node:fs';
import http from 'node:http';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { startGate } from './gate.mjs';
import { about, focused, meant, pressable } from './page.mjs';

/**
 * The computers of Ziva and her bots: a browser of its own for each, with its own cookies. Only the API talks to this,
 * in the words that the owner's laptop understands too (apps/api/src/computers/laptop.service.ts).
 */
const PORT = Number(process.env.PORT) || 4300;
const HOME = process.env.PROFILES || join(process.env.HOME ?? '/tmp', 'browsers');
const IDLE_MS = 15 * 60_000;
const WATCH_MS = 12_000;
const MOST = Number(process.env.MOST_BROWSERS) || 3;
/** What the page is shown on: a website then gives its version for a phone. */
const VIEWS = { wide: { width: 1280, height: 800 }, phone: { width: 430, height: 640 } };
const VIEW = VIEWS.wide;
/** Asked one after the other: some of them turn away a browser that runs on a server. */
const SEARCH = (process.env.SEARCH || 'https://www.google.com/search?q= https://www.bing.com/search?q= https://duckduckgo.com/?q=').split(' ');
const RISKY = /\b(pay|buy|purchase|order|checkout|check out|place (an? |the |your |my )?(order|bid)|bid|donate|transfer|withdraw|send|submit|post|publish|tweet|reply|share|book|reserve|confirm|subscribe|unsubscribe|delete|remove|erase|discard|empty|uninstall|reset|sign out|log ?out|pagar|comprar|enviar|publicar|eliminar|borrar|confirmar|reservar|suscribir)\b|भुगतान|खरीद|भेज|हटा|मिटा|పంపు|కొను|చెల్లించు|తొలగించు/iu;
const WALL = /\/sorry\/|captcha|unusual traffic|are you (a )?(human|robot)|verify (that )?you are (a )?human|just a moment\.\.\.|attention required/i;
const KEYS = { enter: 'Enter', escape: 'Escape', tab: 'Tab', backspace: 'Backspace', delete: 'Delete', space: 'Space', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', home: 'Home', end: 'End', pageup: 'PageUp', pagedown: 'PageDown', ctrl: 'Control', alt: 'Alt', shift: 'Shift' };

const gate = await startGate((process.env.ALLOW ?? '').split(' ').filter(Boolean));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const fine = (more) => ({ ok: true, ...more });
const problem = (name) => ({ ok: false, problem: name });
const asks = (kind, name) => ({ ok: false, asks: kind, name });

class Browser {
  static all = new Map();
  view = VIEW;
  marks = [];
  count = Date.now();
  looking = new Set();
  watched = 0;
  used = Date.now();
  line = Promise.resolve();

  constructor(who, zone) {
    this.who = who;
    this.ready = this.start(zone);
    this.ready.catch(() => Browser.all.delete(who));
  }
  static async of(who, zone) {
    let one = Browser.all.get(who);
    if (!one) {
      if (Browser.all.size >= MOST) await [...Browser.all.values()].sort((a, b) => a.used - b.used)[0].close();
      one = new Browser(who, zone);
      Browser.all.set(who, one);
    }
    one.used = Date.now();
    await one.ready;
    return one;
  }

  async start(zone) {
    const folder = join(HOME, this.who);
    mkdirSync(folder, { recursive: true });
    for (const lock of ['SingletonLock', 'SingletonCookie', 'SingletonSocket']) rmSync(join(folder, lock), { force: true }); // left behind when the container was stopped
    const options = {
      headless: !!process.env.HEADLESS, executablePath: process.env.CHROMIUM || undefined, viewport: VIEW, acceptDownloads: false, locale: 'en-US',
      proxy: { server: `http://127.0.0.1:${gate.port}`, bypass: '<-loopback>' },
      args: ['--disable-quic', '--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--disable-dev-shm-usage', '--mute-audio', '--window-size=1280,900'],
    };
    this.context = await chromium.launchPersistentContext(folder, { ...options, timezoneId: zone }).catch((error) => {
      if (!/timezone/i.test(String(error))) throw error;
      return chromium.launchPersistentContext(folder, options);
    });
    this.context.on('close', () => Browser.all.get(this.who) === this && Browser.all.delete(this.who));
    this.context.on('page', (page) => void this.take(page));
    await this.take(this.context.pages()[0] ?? (await this.context.newPage()));
  }
  /** The newest tab is the one that is used and shown. */
  async take(page) {
    if (this.page === page) return;
    this.page = page;
    this.marks = [];
    if (this.view !== VIEW) await page.setViewportSize(this.view).catch(() => undefined);
    page.on('dialog', (dialog) => void dialog.dismiss().catch(() => undefined));
    page.on('filechooser', () => undefined); // otherwise a window opens that nobody can see
    page.on('close', () => {
      const [last] = this.context.pages().slice(-1);
      if (this.page === page && last) void this.take(last);
    });
    if (this.watched > Date.now()) await this.film();
  }

  /** Pictures are only made while somebody looks. */
  async film() {
    const { page } = this;
    await this.cdp?.detach().catch(() => undefined);
    try {
      const cdp = (this.cdp = await this.context.newCDPSession(page));
      cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
        if (this.cdp !== cdp) return;
        this.show(Buffer.from(data, 'base64'));
        await wait(90);
        await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => undefined);
        if (this.watched < Date.now()) this.dark();
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 62, maxWidth: 1280, maxHeight: 1280 });
      // A page that stands still may send nothing by itself.
      const before = this.count;
      await wait(500);
      if (this.count === before && this.page === page) this.show(await page.screenshot({ type: 'jpeg', quality: 62, timeout: 5000 }));
    } catch {
      /* the tab was closed meanwhile */
    }
  }
  /** In its new shape a page that stands still may not send a picture either, and the old one would stay. */
  async again(view) {
    const { page } = this;
    await wait(500);
    if (this.page !== page || this.view !== view) return;
    const picture = await page.screenshot({ type: 'jpeg', quality: 62, timeout: 5000 }).catch(() => undefined);
    if (picture && this.page === page && this.view === view) this.show(picture);
  }
  show(picture) {
    this.picture = picture;
    this.count++;
    for (const wake of this.looking) wake();
  }
  dark() {
    void this.cdp?.detach().catch(() => undefined);
    this.cdp = undefined;
    this.picture = undefined;
  }
  async look(after, view) {
    this.used = Date.now();
    if (view !== this.view) {
      this.view = view;
      this.marks = [];
      this.picture = undefined;
      await this.page.setViewportSize(view).catch(() => undefined);
      void this.again(view);
    }
    const dark = !this.cdp || this.watched < Date.now();
    this.watched = Date.now() + WATCH_MS;
    if (dark) void this.film();
    if (!this.picture || this.count <= after) {
      await new Promise((resolve) => {
        const wake = () => {
          clearTimeout(timer);
          this.looking.delete(wake);
          resolve();
        };
        const timer = setTimeout(wake, 8000);
        this.looking.add(wake);
      });
    }
    return this.picture && this.count > after ? this.picture : undefined;
  }

  do(order) {
    const done = this.line.then(async () => {
      try {
        const result = await this.act(order);
        return { ...result, title: result.title ?? (await this.page.title().catch(() => '')), url: this.page.url() };
      } catch (error) {
        console.error(`${this.who} ${order.act}: ${String(error).split('\n')[0]}`);
        return problem(/ERR_|Timeout|closed/i.test(String(error)) ? 'unreachable' : 'failed');
      }
    });
    this.line = done;
    return done;
  }
  async settle() {
    await wait(250);
    await Promise.race([this.page.waitForLoadState('domcontentloaded').catch(() => undefined), wait(6000)]);
    await wait(250);
  }
  async go(address) {
    await this.page.evaluate(() => stop()).catch(() => undefined); // whatever still loads would get in the way
    await this.page.goto(address, { waitUntil: 'domcontentloaded', timeout: 25_000 });
    await wait(700);
    return { wall: await this.wall() };
  }
  async wall() {
    const seen = await this.page.evaluate(() => `${document.title} ${document.body?.innerText.slice(0, 600) ?? ''}`).catch(() => '');
    return WALL.test(this.page.url()) || WALL.test(seen);
  }
  async search(words) {
    let last;
    for (const engine of SEARCH) {
      try {
        if (!(await this.go(engine + encodeURIComponent(words))).wall) return fine({ name: words, found: 'search' });
      } catch (error) {
        last = error;
      }
    }
    if (last) throw last;
    return problem('wall');
  }
  async list(seen) {
    this.marks = await this.page.evaluate(pressable, seen);
    return this.marks;
  }
  async press(mark, { sure, act }) {
    if (!mark) return problem('notfound');
    // A long link is a headline: it leads somewhere, and does nothing.
    if (!sure && RISKY.test(mark.name) && !(mark.link && mark.name.split(' ').length > 5)) return asks('press', mark.name);
    const one = this.page.locator(`[data-ziva="${mark.n}"]`).first();
    await one.scrollIntoViewIfNeeded({ timeout: 4000 });
    // The list a box unfolds is drawn outside the page, so the arrow keys choose there.
    const [list, away] = await one.evaluate((element) => [element.matches('select'), !!element.closest('a[target=_blank]')]);
    const tab = away && this.context.waitForEvent('page', { timeout: 5000 }).catch(() => undefined);
    if (list) await one.focus();
    else await one.click({ timeout: 6000, clickCount: act === 'double' ? 2 : 1, button: act === 'right' ? 'right' : 'left' });
    await tab;
    await this.settle();
    return fine({ name: mark.name, ...((await this.wall()) && { problem: 'wall' }) });
  }

  async act(order) {
    const { act, text = '', key = '', sure } = order;
    const { page } = this;
    const marks = this.marks;
    if (act !== 'look') this.marks = [];
    if (act === 'address') {
      const engine = /^https:\/\/www\.google\.com\/search\?q=(.*)$/.exec(text);
      if (engine) return this.search(decodeURIComponent(engine[1]));
      const site = /^https?:\/\//i.test(text) ? text : /^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(text.trim()) ? `https://${text.trim()}` : undefined;
      if (!site) return this.search(text);
      if (!URL.canParse(site)) return problem('unreachable');
      const { wall } = await this.go(site);
      return wall ? problem('wall') : fine({ name: new URL(site).hostname.replace(/^www\./, '') });
    }
    if (act === 'open') {
      // First what is on the page, and only then the whole web.
      const one = page.url().startsWith('http') && meant(text, await this.list(false));
      return one ? this.press(one, order) : this.search(text);
    }
    if (act === 'click' || act === 'double' || act === 'right') {
      if (order.x !== undefined && order.y !== undefined) {
        await page.mouse.click(order.x * this.view.width, order.y * this.view.height, { clickCount: act === 'double' ? 2 : 1, button: act === 'right' ? 'right' : 'left' });
        await this.settle();
        return fine();
      }
      if (order.n && marks.length) return this.press(marks.find(({ n }) => n === order.n), order);
      const all = await this.list(false);
      // "The second one", without numbers on the screen: the second headline of a list.
      return this.press(order.n ? all.filter(({ head }) => head)[order.n - 1] : meant(text, all), order);
    }
    if (act === 'type') {
      const on = await page.evaluate(focused);
      if (on.kind === 'password' && !sure) return asks('password', '');
      await page.keyboard.insertText(text);
      return fine();
    }
    if (act === 'key') {
      if (key === 'alt+left' || key === 'alt+right') await (key === 'alt+left' ? page.goBack({ timeout: 10_000 }) : page.goForward({ timeout: 10_000 }));
      else if (key === 'f5') await page.reload({ waitUntil: 'domcontentloaded', timeout: 20_000 });
      else if (key === 'ctrl+t') await this.context.newPage();
      else if (key === 'ctrl+w') await (this.context.pages().length > 1 ? page.close() : page.goto('about:blank'));
      else if (key === 'ctrl+tab' || key === 'ctrl+shift+tab') {
        const all = this.context.pages();
        const next = all[(all.indexOf(page) + (key === 'ctrl+tab' ? 1 : all.length - 1)) % all.length];
        await next.bringToFront();
        await this.take(next);
      } else {
        const parts = key.split('+').map((part) => KEYS[part] ?? (/^[a-z0-9]$/.test(part) ? part : undefined));
        if (parts.includes(undefined)) return problem('notfound');
        if (!sure && parts.at(-1) === 'Enter') {
          const on = await page.evaluate(focused);
          if (on.kind !== 'none' && !on.search && !(on.kind === 'other' && !RISKY.test(on.name))) return asks('enter', on.name);
        }
        await page.keyboard.press(parts.join('+'));
      }
      await this.settle();
      return fine();
    }
    if (act === 'scroll') {
      if (!sure) await page.mouse.move(this.view.width / 2, this.view.height / 2);
      await page.mouse.wheel(0, (order.amount ?? 6) * 90);
      await wait(200);
      return fine();
    }
    if (act === 'look') return fine({ marks: await this.list(true) });
    if (act === 'close') {
      await (this.context.pages().length > 1 ? page.close() : page.goto('about:blank'));
      return fine();
    }
    if (act === 'read') return fine({ text: (await this.words()).slice(0, 6000) });
    if (act === 'ask') return this.answer(text, order.deep);
    return problem('notfound');
  }
  words() {
    return this.page.evaluate(() => (document.querySelector('main')?.innerText.length > 400 ? document.querySelector('main') : document.body)?.innerText ?? '');
  }
  /** Finds the lines a question is about. When they are not here, a menu or price list on the same site may have them. */
  async answer(question, deep) {
    if (!this.page.url().startsWith('http')) return fine({ found: 'nothing', text: '' });
    const all = async () => about(question, await this.page.evaluate(() => document.body?.innerText ?? ''));
    let seen = await all();
    if (deep && seen.known < seen.words.length) {
      const next = await this.page.evaluate(() => [...document.querySelectorAll('a[href]')].find((link) => link.origin === location.origin && link.href.split('#')[0] !== location.href.split('#')[0] && /\b(menu|our food|dishes|price|pricing|products)\b/i.test(`${link.innerText} ${link.pathname}`))?.href);
      if (next) {
        await this.go(next);
        const menu = await all();
        if (menu.known >= seen.known) seen = menu;
      }
    }
    return fine({ found: seen.found ? 'yes' : seen.words.length ? 'no' : 'nothing', words: seen.words, text: seen.text });
  }

  async close() {
    Browser.all.delete(this.who);
    this.dark();
    for (const wake of this.looking) wake();
    await this.context?.close().catch(() => undefined);
  }
}

setInterval(() => {
  for (const one of Browser.all.values()) if (Date.now() - one.used > IDLE_MS) void one.close();
}, 60_000).unref();

const WHO = /^[a-z]{2,12}$/;
const server = http.createServer(async (request, response) => {
  const send = (status, body) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  try {
    const url = new URL(request.url, 'http://computer');
    let body = {};
    if (request.method === 'POST') {
      let text = '';
      for await (const part of request) if ((text += part).length > 20_000) return send(413, {});
      body = JSON.parse(text || '{}');
    }
    const who = body.who ?? url.searchParams.get('who') ?? 'ziva';
    if (!WHO.test(who)) return send(400, {});
    switch (`${request.method} ${url.pathname}`) {
      case 'GET /state':
        return send(200, { open: await Promise.all([...Browser.all.values()].map(async (one) => ({ who: one.who, title: await one.page?.title().catch(() => ''), url: one.page?.url() ?? '' }))) });
      case 'POST /do':
        return send(200, await (await Browser.of(who, body.zone)).do(body.order));
      case 'GET /screen': {
        const one = Browser.all.get(who);
        if (!one) return send(404, {});
        await one.ready;
        const picture = await one.look(Number(url.searchParams.get('after')) || 0, url.searchParams.get('view') === 'phone' ? VIEWS.phone : VIEWS.wide);
        if (!picture) return response.writeHead(204).end();
        return response.writeHead(200, { 'content-type': 'image/jpeg', 'x-picture': String(one.count) }).end(picture);
      }
      case 'POST /close':
        await Browser.all.get(who)?.close();
        return send(200, {});
      case 'POST /wipe':
        await Browser.all.get(who)?.close();
        rmSync(join(HOME, who), { recursive: true, force: true });
        return send(200, {});
      default:
        return send(404, {});
    }
  } catch (error) {
    console.error(String(error).split('\n')[0]);
    if (!response.headersSent) send(500, {});
  }
});
server.listen(PORT, () => console.log(`Browsers are ready at ${PORT}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => void Promise.all([...Browser.all.values()].map((one) => one.close())).finally(() => process.exit(0)));
