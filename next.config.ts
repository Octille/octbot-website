import type { NextConfig } from 'next';

// Security headers for every page (Caddy adds HSTS; see docs/ARCHITECTURE.md §2).
// Next.js inlines small scripts and styles, so 'unsafe-inline' stays until the dashboard adds nonces.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  // Discord's CDN (avatars, server icons) and song artwork, which comes from the music services' own hosts
  "img-src 'self' data: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const config: NextConfig = {
  output: 'standalone',
  // This folder is the project root (a stray lockfile higher up would otherwise be picked)
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  // Pages re-render on the server (hourly, or per request in the dashboard) and read the changelog's Markdown files then
  // (every page: the nav's "new" dot reads the latest entry's date in the layout)
  outputFileTracingIncludes: {
    '/**': ['./src/content/changelog/*.md'],
  },
  poweredByHeader: false,
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default config;
