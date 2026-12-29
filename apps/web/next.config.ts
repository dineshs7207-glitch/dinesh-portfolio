import type { NextConfig } from 'next';
import { join } from 'node:path';

const config: NextConfig = {
  output: process.env.STANDALONE ? 'standalone' : undefined, // set by the Dockerfile
  outputFileTracingRoot: join(__dirname, '../..'),
  poweredByHeader: false,
  /** The pictures of his videos. */
  images: { remotePatterns: [{ protocol: 'https', hostname: 'i.ytimg.com', pathname: '/vi/**' }] },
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
    /** The admin talks to nobody but this site, and is in no search engine and no cache. */
    const closed = [
      // The office asks for the owner's weather. Visitors are never asked where they are.
      { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=(self)' },
      { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '') + "; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" },
      { key: 'Cache-Control', value: 'no-store' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
    ];
    // His own apps run inside the page, and nowhere else.
    return [{ source: '/((?!apps/).*)', headers: headers('DENY') }, { source: '/apps/:path*', headers: headers('SAMEORIGIN') }, { source: '/admin/:path*', headers: closed }, { source: '/adminlogin', headers: closed }];
  },
};

export default config;
