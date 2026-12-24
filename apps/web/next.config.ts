import type { NextConfig } from 'next';
import { join } from 'node:path';

const config: NextConfig = {
  output: process.env.STANDALONE ? 'standalone' : undefined, // set by the Dockerfile
  outputFileTracingRoot: join(__dirname, '../..'),
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default config;
