// @ts-check
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  packageManager: 'npm',
  testRunner: 'vitest',
  reporters: ['html', 'clear-text', 'progress'],
  // @stryker-mutator/vitest-runner@10.0.0 (latest published) is broken
  // against Vitest 5: its per-test name filter joins suite/test names with
  // a space, but Vitest 5's testNamePattern matches against the chain
  // joined with ' > ' (a documented Vitest 5 breaking change), so every
  // per-test-filtered mutant run selected zero tests and was scored
  // Survived/NoCoverage regardless of what the mutation actually did.
  // Confirmed upstream, fix not yet released:
  // https://github.com/stryker-mutator/stryker-js/issues/6210
  // https://github.com/stryker-mutator/stryker-js/pull/6214
  // Patched locally into node_modules/@stryker-mutator/vitest-runner/dist
  // (see patches/@stryker-mutator+vitest-runner+10.0.0.patch) to apply
  // that PR's fix ahead of an official release — remove the patch and this
  // comment once @stryker-mutator/vitest-runner ships it.
  coverageAnalysis: 'perTest',
  checkers: ['typescript'],
  // Scoped to the modules that actually have unit tests (see the .test.ts
  // files next to each of these). Mutating the rest of src/ (routers,
  // repositories, db.ts, middleware) would dilute the score with files
  // Stryker can only ever report as "NoCoverage" — not a meaningful signal.
  mutate: [
    'src/modules/auth/auth.service.ts',
    'src/modules/classroom/classroom.service.ts',
    'src/modules/gamification/gamification.service.ts',
    'src/modules/session/adaptive.client.ts',
    'src/modules/session/question.repository.ts',
    'src/modules/session/session.service.ts',
  ],
  thresholds: { high: 80, low: 60, break: 50 },
};
