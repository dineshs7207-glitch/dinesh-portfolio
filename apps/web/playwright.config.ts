import { defineConfig, devices } from '@playwright/test';

const azure = {
  AZURE_OPENAI_ENDPOINT: 'http://localhost:4100',
  AZURE_OPENAI_API_KEY: 'test-key',
  AZURE_OPENAI_DEPLOYMENT: 'test-model',
  QUESTIONS_PER_10_MIN: '10000',
};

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
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 810 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: [
    { command: 'node e2e/fake-azure.mjs', port: 4100 },
    { command: 'npm start -w @portfolio/api', cwd: '../..', url: 'http://localhost:4000/api/v1/health', env: azure },
    { command: 'npx next start', port: 3000 },
  ],
});
