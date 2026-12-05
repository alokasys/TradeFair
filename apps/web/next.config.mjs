/**
 * Production is a static export served by Firebase Hosting: deploy-prod.yml
 * builds with STATIC_EXPORT=1, which emits ./out. Without it (local dev,
 * CI), `next build` produces a normal .next build.
 *
 * @type {import('next').NextConfig}
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { version: appVersion } = require('./package.json');

const staticExport = process.env.STATIC_EXPORT === '1';

const nextConfig = {
  transpilePackages: ['@cognimesh/shared-types'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' }, // Google SSO avatars
    ],
    unoptimized: staticExport, // no image optimizer exists in a static bundle
  },
  env: {
    // Read here (build time, Node context) rather than imported directly into
    // client components, which would bundle the whole package.json (scripts,
    // devDependencies) into client JS.
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  ...(staticExport ? { output: 'export' } : {}),
};

export default nextConfig;
