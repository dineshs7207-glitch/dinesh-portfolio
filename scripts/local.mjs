// Runs the whole site on this computer with Node.js alone: no Docker, database or Redis to install.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
process.env.NEXT_TELEMETRY_DISABLED = '1';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 20 || (major === 20 && minor < 12)) stop('This needs Node.js 22 or newer. Get it from https://nodejs.org');
if (existsSync('.env')) process.loadEnvFile('.env');

function stop(message) {
  console.error(`\n${message}`);
  process.exit(1);
}

function npm(what, ...args) {
  console.log(`${what}...`);
  const { status } = spawnSync(`npm ${args.join(' ')}`, { shell: true, stdio: ['ignore', 'ignore', 'inherit'] });
  if (status !== 0) stop(`${what} failed. The reason is in the lines above.`);
}

/** The first free port from `start` up, on this computer only. */
async function freePort(start) {
  for (let port = start; port < start + 50; port++) {
    const free = await new Promise((resolve) => {
      const probe = createServer().once('error', () => resolve(false));
      probe.listen(port, () => probe.close(() => resolve(true)));
    });
    if (free) return port;
  }
  return stop(`No free port near ${start}.`);
}

async function ready(url, child) {
  for (let i = 0; i < 120; i++) {
    if (child.exitCode !== null) stop('The site stopped while starting. The reason is in the lines above.');
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  stop(`${url} did not answer within a minute.`);
}

if (!existsSync('node_modules/.package-lock.json')) npm('Installing (first time only, a minute or two)', 'ci', '--no-audit', '--no-fund');
npm('Building', 'run', 'build');

const children = [];
let setupCode; // the API says it while nobody owns the admin
const start = (args, env, cwd = root) => {
  const child = spawn(process.execPath, args, { cwd, env: { ...process.env, NODE_ENV: 'production', ...env }, stdio: ['ignore', 'pipe', 'inherit'] });
  child.stdout.on('data', (text) => (setupCode ??= /setup code: (\S+)/.exec(String(text))?.[1]));
  children.push(child);
  return child;
};
const closeAll = () => children.forEach((child) => child.kill());
process.on('exit', closeAll);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => process.exit(0));

const apiPort = await freePort(4000);
const webPort = await freePort(3000);

console.log('Starting...');
const api = start(['apps/api/dist/main.js'], {
  PORT: apiPort,
  HOST: '127.0.0.1',
  DATABASE_URL: `embedded:${join(root, 'data', 'postgres')}`,
  REDIS_URL: 'memory',
  SITE_URL: `http://localhost:${webPort}`,
});
await ready(`http://127.0.0.1:${apiPort}/api/v1/health`, api);

const next = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const web = start([next, 'start', '--port', String(webPort), '--hostname', 'localhost'], { API_URL: `http://127.0.0.1:${apiPort}` }, join(root, 'apps/web'));
const address = `http://localhost:${webPort}`;
await ready(address, web);

for (const child of children) child.on('exit', () => stop('The site stopped.'));
console.log(`\nYour portfolio is running at ${address}`);
if (webPort !== 3000) console.log('(Port 3000 is being used by another program.)');
if (setupCode) console.log(`To open your admin, go to ${address}/adminlogin with this setup code: ${setupCode}`);
console.log('Keep this window open. Close it to stop the site.');

if (!process.argv.includes('--no-open')) {
  const [command, ...args] = { win32: ['cmd', '/c', 'start', '""', address], darwin: ['open', address] }[process.platform] ?? ['xdg-open', address];
  spawn(command, args, { stdio: 'ignore', windowsVerbatimArguments: true }).on('error', () => undefined);
}
