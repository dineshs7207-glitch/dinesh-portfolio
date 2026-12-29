import { chromium, defineConfig, devices } from '@playwright/test';

const azure = {
  AZURE_OPENAI_ENDPOINT: 'http://localhost:4100',
  AZURE_OPENAI_API_KEY: 'test-key',
  AZURE_OPENAI_DEPLOYMENT: 'test-model',
  QUESTIONS_PER_10_MIN: '10000',
  MAIL_SERVER: 'localhost:4125',
  COMPUTER_URL: 'http://localhost:4300',
  BOOKING_SCRIPTS: 'http://localhost:4100/',
  WEATHER_URL: 'http://localhost:4100/weather',
};

const ADMIN = /admin\.spec/;

/** Needs PostgreSQL, Redis and a finished `npm run build`. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 15_000 }, // on a call he waits five seconds before he answers
  use: {
    baseURL: 'http://localhost:3000',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
  },
  projects: [
    { name: 'desktop', testIgnore: ADMIN, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 810 } } },
    { name: 'phone', testIgnore: ADMIN, use: { ...devices['Pixel 7'] } },
    // It changes the site, so it waits until the others have looked at it.
    { name: 'admin', testMatch: ADMIN, dependencies: ['desktop', 'phone'], use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: [
    { command: 'node e2e/fake-azure.mjs', port: 4100 },
    { command: 'node e2e/api.mjs', url: 'http://localhost:4000/api/v1/health', env: azure },
    { command: 'node ../computer/server.mjs', url: 'http://localhost:4300/state', env: { HEADLESS: '1', PROFILES: 'e2e/.log/browsers', ALLOW: 'localhost:4100', SEARCH: 'http://localhost:4100/find?q=', CHROMIUM: chromium.executablePath() } },
    { command: 'npx next start', port: 3000, env: { YOUTUBE_URL: 'http://localhost:4100', KEEP_ORDER: '1' } },
  ],
});
