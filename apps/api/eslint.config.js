import nodeConfig from '@cognimesh/config/eslint/node';

export default [
  // Dev-only CLI scripts don't need strict API rules
  { ignores: ['src/lib/seed.ts', 'src/lib/verify-content.ts', 'src/test/**'] },
  ...nodeConfig,
  // import/order requires alphabetisation + blank lines that the existing
  // codebase doesn't follow. Drop it — it's style-only, not a bug catcher.
  {
    rules: {
      'import/order': 'off',
    },
  },
];
