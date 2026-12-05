import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';

const config = [
  {
    // `next lint` used to apply these exclusions implicitly; now that
    // lint runs via plain `eslint .`, they need to be explicit. e2e/ is
    // deliberately excluded to match tsconfig.json's own exclude list —
    // it's a Playwright test suite, not React/JSX code, and applying
    // react/jsx-a11y rules there crashes eslint-plugin-react's version
    // detection on plain .ts files with no JSX at all.
    ignores: ['.next/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'next-env.d.ts', 'e2e/**'],
  },
  ...nextCoreWebVitals,
  {
    rules: {
      // This app deliberately uses window.location.href (a hard
      // navigation) rather than router.push() at every auth-state
      // transition — login, register, demo, Google SSO callback,
      // session-expiry sign-out — specifically so no stale in-memory
      // client state (React state, closures, cachedMe, etc.) survives
      // across the boundary between "old" and "new" auth state. That's
      // the repeated, intentional pattern this rule flags; off project-
      // wide rather than disabled at each of the ~10 call sites.
      '@next/next/no-location-assign-relative-destination': 'off',
    },
  },
];

export default config;
