import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { isPublic } from '../gate.mjs';
import { about, meant } from '../page.mjs';

const pages = {
  '/find': '<title>Results</title><h3><a href="/one">Paradise Biryani House</a></h3><h3><a href="/two">Bawarchi Indian Grill</a></h3>',
  '/blocked': '<title>Sorry</title><p>Our systems have detected unusual traffic from your network.</p>',
  '/one': '<title>Paradise</title><h1>Paradise Biryani House</h1><p>Open every day until ten.</p><a href="/menu">Our menu</a><a href="/two" target="_blank">Second place</a><input type="password" aria-label="Your password"><form><input aria-label="Message"></form><button onclick="document.title=\'paid\'">Pay now</button><button onclick="document.title=\'hello\'">Say hello</button>',
  '/menu': '<title>Menu</title><ul><li>Chicken biryani</li><li>14 dollars</li><li>Masala dosa</li><li>9 dollars</li></ul>',
  '/two': '<title>Bawarchi</title><p>Two</p>',
};
const site = http.createServer((request, response) => {
  const page = pages[request.url.split('?')[0]];
  response.writeHead(page ? 200 : 404, { 'content-type': 'text/html' }).end(page ?? 'nothing');
});
let server;
const say = (order, who = 'ziva') => fetch('http://localhost:4399/do', { method: 'POST', body: JSON.stringify({ who, order, zone: 'America/Chicago' }) }).then((answer) => answer.json());

before(async () => {
  await new Promise((resolve) => site.listen(4398, resolve));
  server = spawn(process.execPath, ['server.mjs'], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, PORT: '4399', HEADLESS: '1', PROFILES: mkdtempSync(join(tmpdir(), 'browsers-')), ALLOW: 'localhost:4398', SEARCH: 'http://localhost:4398/blocked?q= http://localhost:4398/find?q=' },
  });
  await new Promise((resolve) => server.stdout.once('data', resolve));
});
after(() => {
  server.kill();
  site.close();
});

test('only public addresses are let out', () => {
  for (const address of ['8.8.8.8', '1.1.1.1', '2606:4700::1111']) assert.equal(isPublic(address), true, address);
  for (const address of ['127.0.0.1', '10.1.2.3', '172.17.0.1', '172.31.0.9', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '2002:a00:1::', 'nonsense']) assert.equal(isPublic(address), false, address);
});

test('what was said finds what was meant', () => {
  const all = [{ n: 1, name: 'Home' }, { n: 2, name: 'Paradise Biryani House, open now' }, { n: 3, name: 'Paradise' }];
  assert.equal(meant('paradise', all).n, 3);
  assert.equal(meant('the paradise biryani', all).n, 2);
  assert.equal(meant('pizza hut', all), undefined);
  assert.deepEqual(about('do they sell masala dosas', 'Soup\nMasala dosa\n9 dollars').found, true);
  assert.deepEqual(about('do they sell pizza', 'Soup\nMasala dosa').words, ['pizza']);
});

test('a search, a result by its name, a question, and going back', async () => {
  const found = await say({ act: 'address', text: `https://www.google.com/search?q=${encodeURIComponent('best indian restaurants')}` });
  assert.equal(found.ok, true);
  assert.equal(found.title, 'Results'); // the first one turned us away
  assert.equal((await say({ act: 'open', text: 'paradise biryani' })).title, 'Paradise');
  const dish = await say({ act: 'ask', text: 'do they sell chicken biryani', deep: true });
  assert.equal(dish.title, 'Menu');
  assert.match(dish.text, /Chicken biryani\n14 dollars/);
  assert.equal((await say({ act: 'ask', text: 'do they have pizza' })).found, 'no');
  assert.equal((await say({ act: 'key', key: 'alt+left' })).title, 'Paradise');
  assert.equal((await say({ act: 'key', key: 'alt+left' })).title, 'Results');
  assert.equal((await say({ act: 'click', n: 2 })).title, 'Bawarchi');
});

test('what costs or tells something waits for a yes', async () => {
  await say({ act: 'address', text: 'http://localhost:4398/one' });
  assert.deepEqual((({ asks, name }) => ({ asks, name }))(await say({ act: 'click', text: 'pay now' })), { asks: 'press', name: 'Pay now' });
  assert.equal((await say({ act: 'click', text: 'say hello' })).title, 'hello');
  assert.equal((await say({ act: 'click', text: 'pay now', sure: true })).title, 'paid');
  await say({ act: 'click', text: 'your password' });
  assert.equal((await say({ act: 'type', text: 'secret' })).asks, 'password');
  await say({ act: 'click', text: 'message' });
  assert.equal((await say({ act: 'type', text: 'hi' })).ok, true);
  assert.equal((await say({ act: 'key', key: 'enter' })).asks, 'enter');
  const { marks } = await say({ act: 'look' });
  assert.ok(marks.some(({ name }) => name === 'Our menu'));
  assert.equal((await say({ act: 'click', n: marks.find(({ name }) => name === 'Second place').n })).title, 'Bawarchi'); // in a new tab
  assert.equal((await say({ act: 'key', key: 'ctrl+w' })).title, 'paid');
});

test('nothing inside the server can be opened', async () => {
  for (const text of ['http://127.0.0.1:4399/state', 'http://localhost:4399/state', 'http://169.254.169.254/', 'http://10.0.0.1/', 'file:///etc/passwd']) {
    const { title, text: words } = await say({ act: 'address', text });
    assert.doesNotMatch(`${title} ${words ?? ''}`, /open|root:/);
    assert.doesNotMatch((await say({ act: 'read' })).text ?? '', /"open"|root:/, text);
  }
});

test('the screen is a picture, everyone has a browser of their own, and it can be wiped', async () => {
  await say({ act: 'address', text: 'http://localhost:4398/one' });
  const seen = await fetch('http://localhost:4399/screen?who=ziva&after=0');
  assert.equal(seen.status, 200);
  const picture = Buffer.from(await seen.arrayBuffer());
  assert.equal(picture[0], 0xff);
  await say({ act: 'address', text: 'http://localhost:4398/two' }, 'mars');
  const { open } = await fetch('http://localhost:4399/state').then((answer) => answer.json());
  assert.deepEqual(open.map(({ who, title }) => [who, title]).sort(), [['mars', 'Bawarchi'], ['ziva', 'Paradise']]);
  await fetch('http://localhost:4399/wipe', { method: 'POST', body: '{"who":"mars"}' });
  assert.equal((await fetch('http://localhost:4399/screen?who=mars')).status, 404);
});
