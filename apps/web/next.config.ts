import type { NextConfig } from 'next';
import { join } from 'node:path';

const config: NextConfig = {
  output: process.env.STANDALONE ? 'standalone' : undefined, // set by the Dockerfile
  outputFileTracingRoot: join(__dirname, '../..'),
  poweredByHeader: false,
  /** The portfolio used to have its own address. Shared links to it still work. */
  async redirects() {
    return [{ source: '/portfolio', destination: '/', permanent: false }];
  },
  async headers() {
    const headers = (frames: string) => [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: frames },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=()' },
    ];
    // His own apps run inside the page, and nowhere else.
    return [{ source: '/((?!apps/).*)', headers: headers('DENY') }, { source: '/apps/:path*', headers: headers('SAMEORIGIN') }];
  },
};

export default config;
